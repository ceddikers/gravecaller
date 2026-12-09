'use strict';
// The Ronin General: the first B-rank gate boss (docs/plan/19; his scenes are sealed in its SPOILERS file). A samurai
// who fights like a calligrapher, in two forms and a last act:
//   1  sealed (100% to 60%): the bound sword is his brush; what he writes is the attack
//   2  released (60% to 15%): stances (tiger, crane, and the serpent from 45%), each sending its own spirit
//   the last act (15% to his death): the death poem (ronin-scenes.js)
// His body, moves and ink were made in the viewer (tools/ronin/sheet.html) and live in ronin-*.js: each move is a
// timeline of poses and events, and every blow lands through its own warning, which calls strike() here when it fills.
// This file says which moves he picks, how near he comes first, and what happens when he is hit.
// Also his: the raid mechanics (ronin-live.js), the entrance, the release, the last act and the ending
// (ronin-scenes.js), his sounds (core/sfx-ronin.js) and his music (music/ronin.js).

// What each kind of blow does. A warning laid without a blow of its own hits as the move that laid it.
const RN_BLOWS = {
  // form 1
  stride: { dmg: 30, shove: 520 }, ichi: { dmg: 38, shove: 640 }, plant: { dmg: 32, shove: 560 }, flick: { dmg: 22, shove: 320 },
  grind: { dmg: 28, shove: 600 }, behind: { dmg: 30, shove: 640 }, rain: { dmg: 18, shove: 240, down: false }, eight: { dmg: 40, shove: 700 },
  well: { dmg: 34, shove: 640 }, rake: { dmg: 26, shove: 420 }, scroll: { dmg: 30, shove: 520 }, smear: { dmg: 34, shove: 620 },
  shadow: { dmg: 24, shove: 380 }, combo1: { dmg: 32, shove: 560 }, combo2: { dmg: 30, shove: 520 }, combo3: { dmg: 26, shove: 440 },
  // form 2
  tiger: { dmg: 40, shove: 720 }, claw: { dmg: 24, shove: 360 }, clawThorn: { dmg: 20, shove: 300, down: false }, clawTiger: { dmg: 36, shove: 680 },
  stalkCut: { dmg: 30, shove: 520 }, stalkTiger: { dmg: 34, shove: 640 }, crane: { dmg: 32, shove: 560 }, wing: { dmg: 30, shove: 520 },
  wingThorn: { dmg: 20, shove: 300, down: false }, stillCrane: { dmg: 36, shove: 700 }, stillThrust: { dmg: 42, shove: 760 },
  fang1: { dmg: 28, shove: 420 }, fang2: { dmg: 28, shove: 420 }, fangThorn: { dmg: 22, shove: 360 }, coil: { dmg: 38, shove: 700 },
};
const RN_BLOW_ANY = { dmg: 28, shove: 460 };

const RN_FIGHT = {
  hp: 104000, r: 30, might: 5.0,
  // where the release and the last act come
  release: 0.6, last: 0.15, serpent: 0.45, eight: 0.8,
  gap: [[0.5, 0.95], [0.3, 0.65]], tempo: [1, 1.06],
  aim: [2.2, 3.2], walk: [118, 150],
  acts: [
    { slow: 10, sets: [['stride'], ['ichi'], ['plant'], ['flick'], ['rain'], ['scroll'], ['well'], ['rake'], ['shadow'], ['smear'], ['eight'], ['combo1'], ['combo2'], ['combo3'], ['flick', 'plant'], ['stride', 'rain']] },
  ],
};
// how near he wants to be before each starts (he walks in), and the range it suits for picking
RANGES.ronin = {
  stride: 'far', ichi: 'mid', plant: 'close', flick: 'mid', grind: 'close', behind: 'close:10', rain: 'far', eight: 'any:45', well: 'far:18',
  rake: 'mid:16', scroll: 'far:22', smear: 'far:20', shadow: 'mid:16', combo: 'mid:12',
  tiger: 'far:10', claws: 'close', stalk: 'mid', cranes: 'far', wing: 'mid', still: 'close:14', fang: 'mid', coil: 'far:14', shed: 'any:18',
};
const RN_NEAR = { close: 230, mid: 430, far: 2000, any: 2000 };
const rnNear = m => RN_NEAR[(RANGES.ronin[m.replace(/\d+$/, '')] || 'any').split(':')[0]];
// form 2: each stance's moves. The serpent comes from 45%; the dragon only in the mechanic and the last act
const RN_STANCE_MOVES = { tiger: ['tiger', 'claws', 'stalk'], crane: ['cranes', 'wing', 'still'], serpent: ['fang', 'coil', 'shed'] };
// greed answers: form 1, then by stance
const RN_GREED = { 1: ['grind', 'plant'], tiger: ['claws'], crane: ['still'], serpent: ['fang'] };
// moves that need the middle of the court (and, for the scroll, his back to the hunter)
const RN_MID = { eight: { x: 800, y: 760 }, scroll: { x: 800, y: 470, dir: -Math.PI / 2 }, rake: { x: 800, y: 760 } };
BLUE_NOW.ronin = b => !!b.blueNow;

// ---- the poses the fight needs that the viewer didn't: walking, reeling, down on one knee, getting up
{
  const W1 = { ...RN_IDLE, crouch: 1.6, lean: 0.1 }, W2 = { ...RN_IDLE2, crouch: 2.2, lean: 0.12 };
  const K1 = { ...RN_IDLE, stand: [[-2, 9], [6, -8]], crouch: 13, lean: 0.34, head: -0.34, turn: 0, twist: 0.1, hR: { f: 15, s: 5, u: -2 }, hL: { f: 12, s: -6, u: -10 }, wy: 0, wp: -1.45 };
  const K2 = { ...K1, ...{ hR: { f: 16, s: 8, u: -4 }, wy: 0.3, wp: -1.4 } };
  const walk = (form, P) => ({ form, loop: 2, breathe: 0.6, keys: [{ t: 0, p: { ...P } }, { t: 1, p: { ...P, lean: P.lean + 0.02 } }, { t: 2, p: { ...P } }],
    at(T) { return T.wTo ? { x: T.wTo.x, y: T.wTo.y, ang: T.wTo.ang } : null; } });
  Object.assign(RN_ACTS, {
    walk1: walk(1, W1), walk2: walk(2, W2),
    jar1: { form: 1, dur: 0.5, keys: [{ t: 0, p: { ...RN_IDLE } }, { t: 0.12, p: { ...RN_IDLE, lean: -0.16, head: 0.2, crouch: 3 } }, { t: 0.5, p: { ...RN_IDLE } }] },
    jar2: { form: 2, dur: 0.5, keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 0.12, p: { ...RN_IDLE2, lean: -0.16, head: 0.2, crouch: 3 } }, { t: 0.5, p: { ...RN_IDLE2 } }] },
    down1: { form: 1, dur: 30, breathe: 0.6, keys: [{ t: 0, p: { ...RN_IDLE } }, { t: 0.2, p: { ...RN_IDLE, lean: -0.2, head: 0.3, crouch: 4 } }, { t: 0.65, p: { ...K1 } }, { t: 30, p: { ...K1 } }] },
    down2: { form: 2, dur: 30, breathe: 0.6, keys: [{ t: 0, p: { ...RN_IDLE2 } }, { t: 0.2, p: { ...RN_IDLE2, lean: -0.2, head: 0.3, crouch: 4 } }, { t: 0.65, p: { ...K2 } }, { t: 30, p: { ...K2 } }] },
    getup1: { form: 1, dur: 0.9, breathe: 0.4, keys: [{ t: 0, p: { ...K1 } }, { t: 0.5, p: { ...K1, crouch: 6, lean: 0.12, head: 0 } }, { t: 0.9, p: { ...RN_IDLE } }] },
    getup2: { form: 2, dur: 0.9, breathe: 0.4, keys: [{ t: 0, p: { ...K2 } }, { t: 0.5, p: { ...K2, crouch: 6, lean: 0.12, head: 0 } }, { t: 0.9, p: { ...RN_IDLE2 } }] },
  });
}
// a stance change from any stance to any other (the viewer only made the four in order)
function rnStanceAct(to, from) {
  const id = `st-${to}-${from || 'none'}`;
  if (!RN_ACTS[id]) RN_ACTS[id] = rnStanceChange(to, from);
  return id;
}

// ---- in the fight, moves start where he is, and the ink of the last one stays on the floor
RnBody.prototype.go = function (id, dir = this.dir) {
  this.home = { x: this.x, y: this.y };
  this.jump = null; this.z = 0; this.alpha = 1; this.r = 26;
  this.start(id, dir);
};
{
  // between moves in form 2 the shadow under him and the blade's ink still say which stance he's in
  const P = RnBody.prototype, update = P.update;
  P.update = function (dt) {
    update.call(this, dt);
    const A = this.act, s = this.stanceNow;
    if (s && (A.form || 1) >= 2 && !A.shade && !A.stance && !this.isCopy) { this.shades = [[s, 1]]; this.m.coat = { k: s, len: 1 }; }
    if (this.boss && this.boss.parts && this.boss.parts.gourd.broken) this.m.nogourd = true;
  };
  // the shed copy hits as he does
  const shed = rnShed;
  rnShed = function (T, id, wait) { shed(T, id, wait); const C = T.copies[T.copies.length - 1]; if (C) { C.boss = T.boss; C.stanceNow = T.stanceNow; if (T.tearT != null) C.tearT = 9; } };
}

// ---- every warning hurts when it fills (only in the fight: the viewer's warnings are only drawn)
{
  const P = RnFx.prototype, warn = P.warn, step = P.step;
  P.warn = function (s, dur, o = {}) {
    const k = warn.call(this, s, dur, o), T = this.T;
    if (!k.blow && o.blow !== false) k.blow = (T && (T.copyId || T.id)) || 'ink';
    if (o.blow === false) k.blow = null;
    k.from = o.from || null; k.then = o.then || null;
    return k;
  };
  P.step = function (dt) {
    const live = this.marks.slice();
    step.call(this, dt);
    for (const k of live) if (!k.done && k.t >= k.dur) {
      k.done = true;
      const B = this.T && this.T.boss;
      if (B && k.blow) B.strike(k.blow, k.s, new Set(), k.from || this.T, k.col);
      if (k.then) k.then(k);
    }
  };
  Object.defineProperty(P, 'busy', { get() { return this.marks.some(k => k.blow && !k.done) || this.timers.length > 0; } });
  P.disarm = function () { this.marks = []; this.timers = []; };
}

class RoninGeneral {
  constructor(x, y) {
    Object.assign(this, { isBoss: true, team: 'foe', type: 'ronin', name: 'THE RONIN GENERAL', r: RN_FIGHT.r, z: 0, alpha: 1 });
    this.maxHp = this.hp = RN_FIGHT.hp;
    const B = (this.body = new RnBody(x, y));
    B.boss = this; B.home = { x, y };
    B.dir = -Math.PI / 2; B.go('rest', -Math.PI / 2);
    this.rig = B.rig;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.downT = 0; this.check = null;
    this.parts = null; this.move = null; this.then = null; this.dead = false; this.log = [];
    this.stance = null; this.inStance = 0; this.stanceN = 3;
    this.sync(); this.px = this.x; this.py = this.y;
  }
  sync() { const B = this.body; this.x = B.x; this.y = B.y; this.z = B.z || 0; this.ang = B.ang; this.alpha = B.alpha; this.rig = B.rig; }
  get down() { return ['down', 'dying', 'corpse'].includes(this.state); }
  get mech() { return this.state === 'mech'; }
  get staged() { return ['intro', 'release', 'dying', 'corpse'].includes(this.state) || (this.state === 'last' && !this.duelOpen); }
  get untimed() { return this.state === 'release'; }
  get gaze() { return this.state === 'release' || this.state === 'dying' || this.state === 'last'; }
  get shot() { return this.state === 'release' ? { z: 1.15, k: 0.85, up: 90 } : null; }
  get head() { const J = this.rig.J; return J && J.head ? { x: J.head.x, y: J.head.y } : { x: this.x, y: this.y }; }
  get dmgMult() { return RN_FIGHT.might * (1 + this.enrage * 0.1); }
  // he can't be brought below the next thing he has yet to do
  get least() {
    let k = this.finished ? 0 : RN_FIGHT.last;
    if (this.act === 1) k = Math.max(k, RN_FIGHT.release);
    const m = this.nextMech(); if (m) k = Math.max(k, m.at);
    return this.maxHp * k;
  }
  nextMech() { return RN_MECHS.find(m => m.act === this.act && !(this.mechDone || {})[m.id]) || null; }
  get barName() { return this.act === 1 ? 'THE RONIN GENERAL' : 'THE RONIN GENERAL, RELEASED'; }
  // the blue flash: a blue warning in its last moments (The Single Line's draw, Still Water's thrust, the duel)
  get blueNow() {
    if (this.state === 'last') return !!this.duelBlue;
    const B = this.body;
    return this.state === 'move' && B.fx.marks.some(k => k.col === 'blue' && k.blow && !k.done && k.dur - k.t < 0.6);
  }
  light() { return { col: this.act > 1 ? [200, 196, 220] : [214, 210, 236], a: 0.2 * this.body.alpha, r: 220 }; }
  play(id, dir = this.body.dir) { this.body.go(id, dir); }
  rest() { this.play(this.act === 1 ? 'rest' : 'rest2'); }

  // ------------------------------------------------------------ choosing what to do

  seam() {
    const k = this.hp / this.maxHp, mm = this.nextMech();
    if (mm && k <= mm.at + 1e-6) { this.startMech(mm.id); return; }
    if (this.act === 1 && k <= RN_FIGHT.release + 1e-6) { this.release(); return; }
    if (this.act === 2 && !this.lastDone && k <= RN_FIGHT.last + 1e-6) { this.deathPoem(); return; }
    if (this.act === 1) {
      const A = RN_FIGHT.acts[0], hp = k;
      // (the Eight Strokes only from 80%)
      const sets = { ...A, sets: A.sets.filter(s => s[0] !== 'eight' || hp <= RN_FIGHT.eight) };
      this.queue = nextSetOf(this, sets, 3);
      return;
    }
    // form 2: two or three moves in a stance, then a change
    if (!this.stance || this.inStance >= this.stanceN) {
      const can = ['tiger', 'crane', ...(k <= RN_FIGHT.serpent ? ['serpent'] : [])].filter(s => s !== this.stance);
      // (the serpent first, the moment it can come)
      const to = can.includes('serpent') && !this.sawSerpent ? 'serpent' : pick(can);
      if (to === 'serpent') this.sawSerpent = true;
      this.queue = [rnStanceAct(to, this.stance)];
      this.stanceTo = to; this.inStance = 0; this.stanceN = Math.random() < 0.5 ? 2 : 3;
      return;
    }
    const list = RN_STANCE_MOVES[this.stance], at = rangeNow(this);
    const can = list.filter(m => m !== this.lastPick);
    let ws = can.map(m => setWeight(this, [m], at));
    if (!ws.some(w => w > 0)) ws = can.map(m => setWeight(this, [m], at, false));
    let r = Math.random() * ws.reduce((a, w) => a + w, 0), m = can[can.length - 1];
    for (let i = 0; i < can.length; i++) { r -= ws[i]; if (r < 0) { m = can[i]; break; } }
    this.lastPick = m; this.inStance++; this.setIdx++;
    if (this.setIdx > 12 && this.setIdx % 3 === 0) this.enrage++;
    coolMove(this, m, true);
    // Shed Skin: the copy does his last move again while he does another
    if (m === 'shed') { const next = pick(list.filter(q => q !== 'shed')); this.queue = ['shed', next]; this.inStance++; return; }
    this.queue = [m];
  }
  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time }); if (this.log.length > 10) this.log.shift();
    this.then = m;
    const B = this.body, mid = RN_MID[m];
    if (m.startsWith('st-') || m === 'shed') { this.begin(m); return; }
    if (mid ? dist(B, mid) <= 60 : dist(B, this.target()) <= rnNear(m)) this.begin(m);
    else { this.walkTo = mid || null; this.play(this.act === 1 ? 'walk1' : 'walk2', B.dir); this.go('close'); }
  }
  begin(m) {
    const B = this.body, mid = RN_MID[m];
    this.move = m;
    B.wTo = null;
    // (Shed Skin's copy does the last real move again)
    if (m === 'shed') B.lastMove = this.lastReal || 'fang';
    else if (!m.startsWith('st-')) this.lastReal = m;
    const dir = mid && mid.dir !== undefined ? mid.dir : angTo(B, this.target());
    this.play(m, dir);
    B.rate = RN_FIGHT.tempo[this.act - 1];
    if (m.startsWith('st-')) { this.stance = this.stanceTo; B.stanceNow = null; Sfx.play('rnStance'); }
    this.go('move');
  }
  updateMove(dt) {
    const B = this.body, A = B.act, end = A.dur || 3;
    if (this.move && this.move.startsWith('st-') && B.t >= RN_CHANGE) B.stanceNow = this.stance;
    if ((B.t >= end && !B.fx.busy) || B.t >= end + 3) { this.endMove(); return; }
    if (B.t < end * 0.85 || B.fx.busy || !this.queue.length) return;
    this.endMove(true);
  }
  endMove(fast = false) {
    if (!fast && this.state === 'move' && this.move && !this.queue.length && greedy(this, RN_GREED[this.act === 1 ? 1 : this.stance] || [], false, '#c42e24')) fast = true;
    if (this.move && this.move.startsWith('st-')) this.body.stanceNow = this.stance;
    this.move = null; this.check = null; this.weak = false;
    this.gapT = fast ? 0.05 : rand(...RN_FIGHT.gap[this.act - 1]);
    this.body.rate = 1;
    if (!fast) this.rest();
    this.go('idle');
  }

  // Everything a blow touches. true if it hurt anyone
  strike(blow, shapes, got, from, col) {
    if (this.state === 'corpse' || this.state === 'dying') return false;
    const D = RN_BLOWS[blow] || RN_BLOW_ANY, P = G.player;
    const src = { x: from.x, y: from.y, r: 1, isBoss: true, onPerfectDodged: o => this.onPerfectDodged(o) };
    let hurt = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || got.has(t) || (t.z || 0) > 60) continue;
      // (overlapping warnings that fill together hit once)
      if ((t.rnHitAt || -9) > G.simTime - 0.15) continue;
      const s = shapes.find(v => Shape.hits(v, t));
      if (!s) continue;
      const ang = s.k === 'lane' ? s.ang : angTo(s.k === 'circle' || s.k === 'band' ? s : from, t);
      const dmg = D.share ? t.maxHp * D.share : D.dmg * this.dmgMult;
      const r = t.takeHit(dmg, src, { ang, shove: D.shove, down: D.down, counterable: col === 'blue', mech: this.state === 'mech', unblockable: D.sure });
      if (r) { got.add(t); t.rnHitAt = G.simTime; }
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
      case 'intro': this.updateIntro(dt); break;
      case 'idle': {
        this.lookAgain();
        const q = this.target();
        B.dir = turnToward(B.dir, angTo(B, q), RN_FIGHT.aim[this.act - 1] * dt);
        B.ang = B.dir;
        if ((this.gapT -= dt) > 0) break;
        // a hunter at his back, close, is answered with the pommel (form 1)
        if (this.act === 1 && !this.queue.length && dist(B, q) < 200 && Math.abs(angDiff(B.dir, angTo(B, q))) > 2.2 && !moveCooling(this, 'behind')) { coolMove(this, 'behind', true); this.queue = ['behind']; }
        if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
        if (this.queue.length) this.startMove(this.queue.shift());
        break;
      }
      case 'close': {
        this.lookAgain();
        const q = this.walkTo || this.target(), near = this.walkTo ? 30 : rnNear(this.then) * 0.85, a = angTo(B, q);
        const sp = RN_FIGHT.walk[this.act - 1] * (1 + this.enrage * 0.05), w = B.wTo || { x: B.x, y: B.y, ang: B.ang };
        const d = dist(B, q), step = Math.min(d, sp * dt);
        B.wTo = { x: w.x + Math.cos(a) * step, y: w.y + Math.sin(a) * step, ang: a };
        B.dir = a;
        if (d < near || this.t > (this.walkTo ? 6 : 3.4)) { this.walkTo = null; this.begin(this.then); }
        break;
      }
      case 'move': this.updateMove(dt); break;
      case 'jar': if (B.t >= 0.5) jarDone(this); break;
      case 'down':
        if (this.t >= this.downT && this.once('up')) this.play(this.act === 1 ? 'getup1' : 'getup2');
        if (this.did.up && B.t >= B.act.dur) { this.stagger = 0; this.queue = []; this.endMove(); }
        break;
      case 'release': this.updateRelease(dt); break;
      case 'mech': this.updateMech(dt); break;
      case 'last': this.updateLast(dt); break;
      case 'dying': this.updateDying(dt); break;
    }
    B.update(dt * (B.rate || 1));
    keepInRoom(B, 10);
    if (B.wTo) { B.wTo.x = B.x; B.wTo.y = B.y; }
    this.sync();
  }

  // ------------------------------------------------------------ thrown back, knocked down, staggered

  jar() {
    if (this.staged || this.state === 'mech' || this.state === 'down' || this.state === 'last') return false;
    this.queue = []; this.move = null; this.check = null; this.body.fx.disarm();
    this.play(this.act === 1 ? 'jar1' : 'jar2');
    this.go('jar');
  }
  knockDown(sec) {
    this.downT = sec; this.queue = []; this.move = null; this.check = null; this.body.fx.disarm();
    this.play(this.act === 1 ? 'down1' : 'down2');
    Sfx.play('rnKneel');
    this.go('down');
  }
  onPerfectDodged(opts) { this.addStagger(opts && opts.counterable ? 60 : 20); }
  addStagger(v) {
    if (this.down || this.staged || this.state === 'mech' || this.state === 'last') return;
    this.stagger += v * 0.5;
    if (this.stagger < PARTS.full) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    rnBurst(this.body.fx, { x: this.x, y: this.y }, 1.4);
    this.knockDown(4 + holdFast());
  }

  // ------------------------------------------------------------ being hit

  takeHit(dmg, src, opts = {}) {
    if (this.staged) return null;
    const P = G.player, mine = src === P, B = this.body;
    if (this.state === 'mech') { if (this.mechHit) return this.mechHit(dmg, src, opts); return null; }
    if (this.state === 'last') return this.duelHit(dmg, src, opts);
    // Still Water: struck while he stands in it, he answers with the thrust
    if (mine && this.move === 'still' && B.t < 2.05 && !this.stillAnswered) {
      this.stillAnswered = true; B.fx.disarm(); this.queue = [];
      FX.bitBurst(this.x, this.y, 70, 5, { speed: 220, up: 160, life: 0.35, cols: ['#f4ead6', '#8a8794', '#0b0a0e'] });
      Sfx.play('rnParry');
      this.begin('stillHit');
      return null;
    }
    const front = Math.abs(angDiff(this.ang, angTo(this, src || P)));
    if ((this.blueNow || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); Sfx.play('rnSeal'); feel(5, this);
      FX.ring(this.x, this.y, 20, 300, '#6ab8ff', 0.5, 10);
      rnBurst(B.fx, { x: this.x, y: this.y }, 1.2);
      P.gainAuth(AUTH.counter);
      B.fx.disarm();
      this.hurt(dmg * 1.5);
      if (this.state !== 'dying') this.knockDown(2.9);
      return 'hit';
    }
    if (mine) this.struckAt = G.simTime;
    if (this.down) dmg *= this.weak ? 1.5 : 1.3;
    this.flash = 0.07;
    const a = opts.ang || 0;
    if (!this.down) this.rig.flinch(a, (opts.tier || 1) >= 2 ? 50 : 24);
    const J = this.rig.J, at = J && (J.chest || J.head);
    if (at) FX.bitBurst(at.x, at.y, at.u || 80, (opts.tier || 1) >= 2 ? 7 : 4, { ang: a, speed: 200, up: 140, life: 0.4, cols: ['#f4ead6', '#4a4752', '#0b0a0e'] });
    this.hurt(dmg);
    if (this.state !== 'dying') this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    return 'hit';
  }
  hurt(v) {
    this.hp = Math.max(this.least, this.hp - v);
    if (this.hp <= 0) this.die();
  }

  // ------------------------------------------------------------ drawing

  drawOver(g) {
    if (this.check) { const J = this.rig.J; if (J && J.head) drawCheckBar(g, this.check, { x: J.head.x, y: J.head.y, u: J.head.u }, 40); }
  }
  drawGround(ctx) { this.body.drawGround(ctx); if (this.drawMechGround) this.drawMechGround(ctx); }
  draw(ctx, alpha = 1) {
    const B = this.body, J = B.rig.lerpJ ? B.rig.lerpJ(alpha) : B.rig.J;
    if (J && J !== B.rig.J) for (const k in B.rig.J) { const v = B.rig.J[k]; if (Array.isArray(v) && Array.isArray(v[0])) J[k] = v; }
    if (!J) return;
    let tint = null;
    if (this.flash > 0) tint = { color: '#ffffff', a: Math.min(0.18, this.flash * 3) };
    else if (this.blueNow) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(B.t * 22)) * 0.34 };
    B.lit = this.lit;
    B.draw(ctx, { J, tint, cue: (B.m && B.m.nogourd ? 'ng' : '') });
    if (this.drawMechOver) this.drawMechOver(ctx);
  }
}
// the same choices as the other bosses (go, once, and whom he goes for: one time in ten, a shadow)
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) RoninGeneral.prototype[f] = Ashfang.prototype[f];

// ---------------------------------------------------------------- his parts (plan 19 section 8; the hat never breaks)
//   gourd  form 1, from his left side: his floor ink dries sooner
//   arm    form 2, the inked arm, best in Dotting the Eyes' stagger: his spirits are written in slower
//   tails  form 2, from behind: a tear, and a short stagger
//   binding  form 1, only while he is down under his own seal (the Seal Comes Down won): the cloth on the sealed sword
//            tears, and his Ink Stride and The Single Line lose their thorns (half damage) for the rest of form 1
//            (what it gives: data/ronin.js; the rnParts challenge still asks only for the first three)
// (binding: 1,560 toughness, about 4 s of steady hits from a level-21 hunter, inside the 8 s he is down)
const RN_PARTS = { gourd: 0.05, arm: 0.055, tails: 0.04, binding: 0.003 };
const rnSealDown = b => b.act === 1 && b.state === 'down' && !!b.weak;
Object.assign(RoninGeneral.prototype, {
  partFor(p) {
    if (this.act === 1) return rnSealDown(this) && this.parts.binding && !this.parts.binding.broken ? 'binding' : 'gourd';
    const back = Math.abs(angDiff(this.ang, angTo(this, p))) > 2.0;
    return back ? 'tails' : 'arm';
  },
  partHidden(name) {
    if (name === 'binding') return !this.parts.binding.broken && !rnSealDown(this);
    return (name === 'gourd') !== (this.act === 1) && !this.parts[name].broken;
  },
  partAt(name) {
    const J = this.rig.J, B = this.body, c = Math.cos(B.ang), s = Math.sin(B.ang);
    if (!J || !J.O) return { x: this.x, y: this.y, u: 60, r: 30 };
    if (name === 'gourd') return { x: J.O.x + s * 9 * AU, y: J.O.y - c * 9 * AU, u: Math.max(8, J.O.u - 2 * AU), r: 30 };
    if (name === 'arm') { const e = J.aR[1]; return { x: e.x, y: e.y, u: e.u, r: 34 }; }
    if (name === 'binding') { const m = B.along(RN_SEALED * 0.5); return { x: m.x, y: m.y, u: Math.max(8, m.u), r: 40 }; }
    return { x: J.O.x - c * 9 * AU, y: J.O.y - s * 9 * AU, u: Math.max(8, J.O.u - 6 * AU), r: 36 };
  },
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name), f = this.body.fx;
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    if (name === 'gourd') { Sfx.play('rnSplash'); f.splash({ ...at, u: at.u }, 22, 0, Math.PI, 1); f.wash(at.x, at.y, 46, { life: 4, grow: 8 }); }
    else if (name === 'arm') { Sfx.play('rnSplash'); f.splash({ ...at }, 16, this.ang + Math.PI / 2, 1.2, 1); f.wisp(at, 10); }
    else if (name === 'binding') { this.body.tearT = 0; Sfx.play('rnTear'); f.scrap({ ...at, u: at.u + 6 }, 16, 1.2); f.wisp(at, 6); }
    else { Sfx.play('rnTear'); f.scrap({ ...at, u: at.u + 10 }, 12, 1); if (!this.down && !this.staged && this.state !== 'mech' && this.state !== 'last') this.knockDown(1.6); }
  },
});
// blows on him wear the aimed part down (not while he can't be hurt)
{
  const take = RoninGeneral.prototype.takeHit;
  RoninGeneral.prototype.takeHit = function (dmg, src, opts = {}) {
    const r = take.call(this, dmg, src, opts);
    if (r === 'hit' && src === G.player && this.parts && this.state !== 'mech' && this.state !== 'last') chipPart(this, this.partFor(G.player), dmg * partShare(this), opts.echo);
    return r;
  };
}
// a broken binding: in form 1, Ink Stride's stroke no longer stands up as thorns, and it and The Single Line hit for half
RN_BLOWS.strideBare = { dmg: 15, shove: 520 }; RN_BLOWS.ichiBare = { dmg: 19, shove: 640 }; RN_BLOWS.combo1Bare = { dmg: 16, shove: 560 };
{
  const bare = b => b.act === 1 && !!b.parts && !!b.parts.binding && b.parts.binding.broken;
  const strike = RoninGeneral.prototype.strike;
  RoninGeneral.prototype.strike = function (blow, ...rest) {
    return strike.call(this, bare(this) && ['stride', 'ichi', 'combo1'].includes(blow) ? blow + 'Bare' : blow, ...rest);
  };
  // (Ink Stride's thorns are the only form 1 thorns 62 high)
  const thorn = RnFx.prototype.thorn;
  RnFx.prototype.thorn = function (pts, o = {}) {
    const T = this.T, B = T && T.boss;
    if (B && bare(B) && (o.h === 62) && ['stride', 'combo1'].includes(T.id)) return;
    return thorn.call(this, pts, o);
  };
}
// a broken gourd: his floor ink holds 30% less long; a broken arm: his spirits are written in 30% slower
{
  const stroke = RnFx.prototype.stroke;
  RnFx.prototype.stroke = function (pts, o = {}) {
    const B = this.T && this.T.boss;
    if (B && B.parts && B.parts.gourd.broken && !o.air) o = { ...o, hold: (o.hold || 0.6) * 0.7, rest: (o.rest ?? 2.5) * 0.7 };
    return stroke.call(this, pts, o);
  };
}

BOSSES.ronin = {
  name: 'The Ronin General', title: 'THE RONIN GENERAL', bar: 'THE RONIN GENERAL', size: 66, him: 'him',
  tones: ['#c42e24', '#f4ead6', '#0b0a0e', '#e0553a'],
  act2: ['#f4ead6', '#c42e24'],
  xp: 2600, will: 7, par: [380, 480],
  trick: run => ['Ink read', Math.min(10, (run.counters || 0) * 2 + (run.staggers || 0) + (run.mechs || 0) * 2)],
  earned: run => ({ rnNopot: run.potions === 0, rnFast: run.time < 400, rnNohit: run.hits === 0, rnMechs: (run.mechs || 0) >= 2,
    rnParts: !!(G.boss && G.boss.parts && ['gourd', 'arm', 'tails'].every(k => G.boss.parts[k].broken)) }),
  record: s => ({ clears: (s.bosses.ronin || {}).clears || 0, best: (s.bosses.ronin || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.ronin = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    RnCourt.plant(room);
    // he kneels at the foot of the scroll, his back to the gate
    const b = new RoninGeneral(800, 300);
    b.parts = bossParts(Object.fromEntries(Object.entries(RN_PARTS).map(([k, v]) => [k, v * b.maxHp])));
    return b;
  },
  rise() { Sfx.play('rnSeal'); },
  status(b) { return []; },
  lab: ['stride', 'ichi', 'plant', 'flick', 'grind', 'behind', 'rain', 'eight', 'well', 'rake', 'scroll', 'smear', 'shadow', 'combo1', 'combo2', 'combo3',
    'tiger', 'claws', 'stalk', 'cranes', 'wing', 'still', 'fang', 'coil', 'shed'],
  // (the lab's buttons set b.act before calling this, so the painted world goes by what is shown, not by b.act)
  labAct(b, a) {
    a = Math.min(2, a); b.act = a;
    if ((a === 2) !== !!RnDomain.on) RnDomain.set(a === 2);
    if (a === 2) { b.stance = b.stance || 'tiger'; b.body.stanceNow = b.stance; }
    b.rest();
  },
  labCheck: ['THE DEATH POEM', b => { if (b.act === 1) BOSSES.ronin.labAct(b, 2); b.queue = []; b.deathPoem(); }],
};

// ---------------------------------------------------------------- his five challenges
FEATS.push(
  { id: 'rnNopot', boss: 'ronin', name: 'Dry Brush', desc: 'Defeat the Ronin General without using a potion' },
  { id: 'rnFast', boss: 'ronin', name: 'One Stroke', desc: 'Defeat the Ronin General in under 6:40' },
  { id: 'rnParts', boss: 'ronin', name: 'Torn Silk', desc: 'Break his gourd, his inked arm and his coat tails in one fight' },
  { id: 'rnMechs', boss: 'ronin', name: 'Unsealed', desc: 'Stop the falling seal and the dragon painting in one fight' },
  { id: 'rnNohit', boss: 'ronin', name: 'Clean Paper', desc: 'Defeat the Ronin General without being hit' },
);
