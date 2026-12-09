'use strict';
// The yard (docs/plan/09, Part E): the sunken ring at home, out in front of Brannoch's lodge. Walking into it draws his
// weapon and brings his shadows round him, ready to fight; walking out puts it away and heals him. Nothing in it is
// earned or written down, apart from the six drills' salt, and he can't die there: his health stops at 1.
//
// In the middle stands the training post (TrainingPost): a thick stake bound in chain, a dented helm on top, one iron arm
// on a collar with a weight hung from its end. It has its own small skeleton (the user's rule: no borrowed rigs), three
// parts to break that grow back, a stagger bar, and health that fills again. What it does is set at the slate (Slate,
// below): stand still, a slow swing to dodge, the same swing with the blue flash to counter, shapes on the floor to read,
// a hooked chain to break out of, or a crowd to cut through. Any monster he has killed can be called into the ring
// instead (the Bestiary's trial, moved home, with his own build). The slate also lists everything he can do, with his own
// keys, and shows any of it done; and it keeps Brannoch's six drills.

// hp, part: the post's health and each part's, in his attack power (so it lasts as long at level 40 as at level 4).
// regrow: seconds until a broken part is back. refill: seconds without a blow until its health fills. down: how long a
// full stagger bar holds it down. grit: how much a blow staggers it. window: the readouts' "a second" is over this long.
const YARD = {
  in: 0.9,
  hp: 60, part: 10, regrow: 6, refill: 4, down: 3, grit: 1.6, window: 3,
  swing: { every: 3, tell: 0.9, blue: 0.55, sweep: 0.16, span: 2.4, r: 175, dmg: 0.06 },
  floor: { every: 2.2, tell: 1, dmg: 0.05 },
  grab: { every: 4.2, tell: 0.85, fly: 0.2, len: 430, w: 70, n: 4, hold: 2.6, dmg: 0.03 },
  crowd: { n: 12, every: 0.35 },
  salt: 20, breakIn: 20, title: 'Yard-Proven',
};
const wrapA = d => Math.atan2(Math.sin(d), Math.cos(d));
const lerpA = (a, b, k) => a + wrapA(b - a) * k;

// The ring, in world units: the sketch's sand (world/home.js, HOME_SK.yard)
const yardRing = () => ({ x: hx(HOME_SK.yard.x), y: hy(HOME_SK.yard.y), rx: HOME_SK.yard.rx / ART_S, ry: HOME_SK.yard.ry / (ART_S * TILT) });

// What can be called into the ring: the Bestiary's monsters, and the Kennel's wolves
const YARD_WOLVES = [
  { id: 'fangling', waves: [[['fangling', 3]], [['fangling', 5]], [['fangling', 4], ['ridgeback', 1]]] },
  { id: 'ridgeback', waves: [[['ridgeback', 1]], [['ridgeback', 1], ['fangling', 3]], [['ridgeback', 2]]] },
  { id: 'howler', waves: [[['howler', 1], ['fangling', 2]], [['howler', 1], ['fangling', 4]]] },
];
const yardCalls = () => [...YARD_WOLVES, ...BEASTS];
const mobName = t => (KITS[t] ? KITS[t].name : SHADOW_DEFS[t] ? SHADOW_DEFS[t].name : t[0].toUpperCase() + t.slice(1));
const mobGate = t => (KITS[t] ? KITS[t].gate : GATES.kennel.name);
// Something died in a gate: he has met its kind (Wolf.die and Monster.die)
function noteMet(type) { if (G.yard || G.trial || G.again || G.lab || G.state === 'bestiary') return; (G.save.met || (G.save.met = {}))[type] = 1; }
// Every kind he has met: killed, raised, or in a gate he has cleared (for saves from before the yard)
function metTypes(s) {
  const have = new Set(Object.keys(s.met || {}));
  for (const sh of s.shadows) have.add(sh.type);
  for (const id in GATES) if (bossRec(s, GATES[id].boss).clears > 0) {
    if (id === 'kennel') YARD_WOLVES.forEach(w => have.add(w.id));
    for (const b of BEASTS) if (KITS[b.id].gate === GATES[id].name) have.add(b.id);
  }
  return yardCalls().filter(c => have.has(c.id));
}

// What the post can do, set at the slate: [id, name, what it does, what it teaches]
// (GRAB only once he has been held by something, so it means something: plan 21)
const postShown = (s, id) => id !== 'grab' || s.clears > 0 || !!(s.tut && s.tut.held);
const POST_MODES = [
  ['still', 'STILL', 'It stands there and takes it.', 'Light attack chains, heavy attacks, damage'],
  ['swing', 'SWING', `A slow, marked swing every ${YARD.swing.every} seconds.`, 'The perfect dodge'],
  ['blue', 'BLUE', 'The same swing, with the blue flash.', 'Counters, and which of your moves can counter'],
  ['floor', 'FLOOR', 'Circles, cones, lanes and rings, at a boss\'s timing.', 'Reading shapes'],
  ['grab', 'GRAB', 'A hooked chain, thrown at you.', 'Breaking out: press any attack'],
  ['crowd', 'CROWD', `${YARD.crowd.n} small enemies that keep coming.`, 'Fighting many at once'],
];

// Brannoch's drills. got: how far along this visit is, need: how far it has to get
const DRILLS = [
  { id: 'chain', name: 'The Chain', say: () => `Land each of your heavy attacks on the post (after 0 to ${chainMax()} light attacks).`, need: () => chainMax() + 1, got: Y => Y.fins.length },
  { id: 'step', name: 'The Step', say: () => 'Perfect-dodge five of the post\'s swings in a row (SWING or BLUE).', need: () => 5, got: Y => Y.top },
  { id: 'answer', name: 'The Answer', say: () => 'Counter the post\'s blue swing three times (BLUE).', need: () => 3, got: Y => Y.counters },
  { id: 'aim', name: 'The Aim', say: () => 'Break one of the post\'s parts: aim at its helm, its arm or its base.', need: () => 1, got: Y => Y.parts },
  { id: 'break', name: 'The Break', say: () => `Fill the post's stagger bar within ${YARD.breakIn} seconds of the first blow.`, need: () => 1, got: Y => (Y.fast ? 1 : 0) },
  { id: 'word', name: 'The Word', say: () => 'Call a signature, and raise six with Gravecall.', need: () => 7, got: Y => Math.min(1, Y.sigs) + Math.min(6, Y.raised), show: Y => `SIGN ${Math.min(1, Y.sigs)}/1  RAISED ${Math.min(6, Y.raised)}/6` },
];
const drillsDone = s => DRILLS.filter(d => (s.drills || {})[d.id]).length;

// ---------------------------------------------------------------- the training post

// Its pixels, drawn by the rasteriser and kept by pose: a: which of 48 ways the arm points, lean: art pixels its top is
// pushed over, helm/arm/base: which parts are on it, tint: 'blue' while a blue swing can be countered
const POST_SPR = new Map();
function postSprite(o) {
  const key = `${o.a}|${o.lean}|${+o.helm}${+o.arm}${+o.base}|${o.tint}`;
  let st = POST_SPR.get(key);
  if (st) return st;
  if (POST_SPR.size > 400) POST_SPR.clear();
  const wood = HRR(...HOME_COL.wood.slice(1)), dark = HRR(...HOME_COL.wood.slice(0, 4)), iron = ramp('#5a606e', 0.5), rust = ramp('#6a4a3a', 0.4), stone = ramp('#5a5c68', 0.35, 0.55), chain = ramp('#8a8e9c', 0.5);
  const P = (x, h) => HP(x + o.lean * h / 60, -h), add = (p, dx, dy) => HP(p.x + dx, p.y + dy), a = o.a / 48 * TAU;
  prBegin(-46, -80, 46, 20);
  const piv = P(0, 38), tip = o.arm ? add(piv, Math.cos(a) * 27, Math.sin(a) * 27 * TILT) : add(piv, Math.cos(a) * 5, 22);
  const arm = () => {
    prPart(); prCap(piv, tip, 2.2, 1.8, iron);
    if (o.arm) {
      // a short chain from the end, and the weight on it
      const w = add(tip, 0, 10);
      prPart(); prCap(tip, add(tip, 0, 6), 0.9, 0.9, chain);
      prPart(); prEll(w, 3.6, 3.8, rust);
      prDot(add(w, -1, -2), PK('#c89070'));
    } else {
      // knocked loose: it hangs off the collar, and its weight lies at the foot
      prPart(); prEll(HP(-18, 1), 3.6, 2.6, rust);
    }
  };
  const back = o.arm && Math.sin(a) < -0.05;
  if (back) arm();
  // the base: a block of stone with the stake set in it, and wedges driven in round it
  prPart(); prPoly([HP(-15, 4), HP(15, 4), HP(16, -1), HP(12, -6), HP(-12, -6), HP(-16, -1)], stone, 0.6);
  if (!o.base) { prLine(HP(-1, -6), HP(1, -2), PK('#141018')); prLine(HP(1, -2), HP(-2, 3), PK('#141018')); prLine(HP(6, -5), HP(9, 1), PK('#141018')); }
  for (const s of [-1, 1]) { prPart(); prPoly([HP(s * 4, -6), HP(s * 9, -6), HP(s * 5, -11)], dark, 0.4); }
  // the stake, and the chain wound round it
  prPart(); prCap(P(0, 3), P(0, 54), 4.6, 4, wood);
  for (let i = 0; i < 5; i++) { const h = 12 + i * 4; prPart(); prCap(P(-5, h), P(5, h + 2.5), 1.2, 1.2, chain); prDot(P(-2, h + 0.8), PK('#262832')); prDot(P(2, h + 1.8), PK('#262832')); }
  prPart(); prCap(P(5, 12), P(7, 5), 0.9, 0.9, chain);
  // the collar the arm turns on
  prPart(); prEll(piv, 6, 2.4, iron);
  if (o.helm) {
    // a pot helm, dented on one side, with a slit to look through
    prPart(); prPoly([P(-7, 52), P(7, 52), P(7.5, 59), P(5, 64), P(0, 66), P(-5, 64), P(-7.5, 59)], iron, 0.9);
    prLine(P(-5, 58), P(5, 58), PK('#0a0a10'));
    prDot(P(-2, 55), PK('#0a0a10')); prDot(P(2, 55), PK('#0a0a10'));
    prDot(P(3, 62), PK('#2a2c36')); prDot(P(4, 61), PK('#2a2c36')); prDot(P(3, 61), PK('#3a3e4a'));
    for (const x of [-6, 6]) prDot(P(x, 53), PK('#c8a868'));
  } else {
    // knocked off: the stake's top is split, and the helm lies by the base
    prPart(); prPoly([P(-4, 53), P(-2, 57), P(0, 54), P(2, 58), P(4, 53)], wood, 0.5);
    prPart(); prPoly([HP(15, 3), HP(27, 3), HP(26, -4), HP(21, -7), HP(16, -4)], iron, 0.8);
    prLine(HP(17, -1), HP(25, -1), PK('#0a0a10'));
  }
  if (!back) arm();
  const tint = o.tint === 'blue' ? { color: '#4aa8ff', a: 0.45 } : null;
  st = sprKeep({}, true, tint, '#ffb468');
  POST_SPR.set(key, st);
  return st;
}

class TrainingPost {
  constructor(x, y) {
    Object.assign(this, {
      isBoss: true, team: 'foe', type: 'post', name: 'THE POST', barName: 'THE TRAINING POST', noPool: true, thing: true,
      x, y, z: 0, r: 24, ang: Math.PI / 2, state: 'idle', t: 0, act: 1, stagger: 0, flash: 0, dead: false, hidden: false,
      arm: -0.5, spin: 0, lean: 0, leanV: 0, leanPx: 0, quiet: 0, cd: 1.5, mv: null, held: null, fillAt: 0, downFor: YARD.down, kind: 0, log: [], queue: [],
    });
    this.maxHp = this.hp = 1000;
    this.parts = bossParts({ helm: 60, arm: 60, base: 60 });
    this.rig = { J: null, spr: null };
    this.pose();
  }
  light() { return { r: 1, col: [0, 0, 0], a: 0 }; }
  get down() { return this.state === 'down'; }

  // Stepped up to: as tough as he is strong. Its health and its parts go with his attack.
  wake(p) {
    const atk = p.atkP || 10;
    this.thing = false; this.maxHp = this.hp = Math.round(atk * YARD.hp);
    for (const k in this.parts) { const pt = this.parts[k]; pt.max = pt.hp = Math.round(atk * YARD.part); pt.broken = false; }
    Object.assign(this, { stagger: 0, state: 'idle', t: 0, mv: null, cd: 1.2, quiet: 0, held: null });
  }
  // Left alone again: whole, still, and something in the room
  rest() {
    Object.assign(this, { thing: true, mv: null, state: 'idle', stagger: 0, held: null, flash: 0 });
    this.hp = this.maxHp;
    for (const k in this.parts) { const pt = this.parts[k]; pt.broken = false; pt.hp = pt.max; }
  }

  // Its skeleton: the foot, the helm, the collar, the arm's end, and the three parts' middles (world units, u up)
  pose() {
    const k = 1 / ART_S, lean = this.lean + (this.parts.base.broken ? 0.14 : 0) + (this.down ? 0.12 + Math.sin(this.t * 2.2) * 0.04 : 0);
    this.leanPx = clamp(Math.round(lean * 15) * 2, -4, 4);
    const top = h => ({ x: this.x + this.leanPx * h / 60 * k, y: this.y, u: h * k }), a = this.arm, piv = top(38);
    const tip = this.parts.arm.broken ? { x: piv.x + Math.cos(a) * 5 * k, y: piv.y, u: piv.u - 22 * k } : { x: piv.x + Math.cos(a) * 27 * k, y: piv.y + Math.sin(a) * 27 * k, u: piv.u - 6 * k };
    this.rig.J = {
      root: { x: this.x, y: this.y, u: 0 }, pivot: piv, tip,
      helm: { ...top(59), r: 22 }, arm: { x: (piv.x + tip.x) / 2, y: (piv.y + tip.y) / 2, u: (piv.u + tip.u) / 2, r: 24 }, base: { x: this.x, y: this.y, u: 6 * k, r: 28 },
    };
  }
  partAt(name) { return this.rig.J[name]; }
  // The part nearest the cursor (the parts system then checks it is really on it: boss/parts.js)
  partFor(P) {
    const m = P.aimPt, J = this.rig.J;
    if (!m || !J) return 'helm';
    const mx = scrX(m.x, m.y), my = scrY(m.x, m.y);
    let best = 'helm', bd = 1e9;
    for (const n of ['helm', 'arm', 'base']) { const q = J[n], d = Math.hypot(scrX(q.x, q.y) - mx, scrY(q.x, q.y, q.u) - my); if (d < bd) { bd = d; best = n; } }
    return best;
  }
  breakPart(name) {
    const pt = this.parts[name], at = this.partAt(name);
    pt.broken = true; pt.hp = 0; pt.back = G.simTime + YARD.regrow;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    FX.burst(at.x, at.y, 26, name === 'base' ? '#9a9080' : '#d8dce8', { speed: 460, life: 0.8, size: 8, up: 320, grav: 800, z: at.u });
    if (name === 'arm' && this.mv && this.mv.k !== 'floor') { this.mv = null; this.cd = 1; }   // (no arm, nothing to swing)
    Yard.note('part');
  }
  jar() { this.leanV += 2.5; }
  onPerfectDodged(opts) { this.addStagger(opts.counterable ? 45 : 15); if (this.mv && this.mv.k === 'swing') this.mv.dodged = true; }

  addStagger(v) {
    if (this.down || this.thing) return;
    if (this.stagger <= 0) this.fillAt = G.simTime;
    this.stagger += v;
    Yard.dealt(0, v);
    if (this.stagger < PARTS.full) return;
    this.stagger = PARTS.full;
    G.run.staggers++; G.player.gainAuth(AUTH.stagger);
    Sfx.play('stagger'); feel(5, this);
    FX.ring(this.x, this.y, 30, 220, '#ffe07a', 0.5, 8);
    this.state = 'down'; this.t = 0; this.downFor = YARD.down; this.mv = null;
    Yard.note('stagger', G.simTime - this.fillAt);
  }

  takeHit(dmg, src, opts = {}) {
    if (this.dead || this.thing) return null;
    const P = G.player, M = this.mv;
    // a counter: a move that can counter, from in front of the blue swing while it flashes
    if (M && M.k === 'swing' && M.blue && ((M.t >= M.tell - YARD.swing.blue && M.t < M.tell) || lateCounter(this, opts)) && src === P && opts.counter && Math.abs(angDiff(M.ang, angTo(this, P))) < 1.3) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 240, '#6ab8ff', 0.5, 10);
      FX.burst(this.x, this.y, 22, '#9fd0ff', { z: 70, speed: 420, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.spin = 10 * (angDiff(M.ang, angTo(this, P)) >= 0 ? -1 : 1);   // (the arm is knocked spinning)
      this.mv = null; this.cd = YARD.swing.every; this.state = 'down'; this.t = 0; this.downFor = 1.5;
      this.hurt(dmg * 1.5, opts);
      Yard.note('counter');
      return 'hit';
    }
    if (this.down) dmg *= 1.3;
    if (src === P) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.hurt(dmg, opts);
    this.addStagger((src === P ? (opts.stagger || 1.5) : (opts.stagger || 1)) * YARD.grit);
    return 'hit';
  }
  // It rocks away from a blow, and the arm swings round on its collar
  hurt(dmg, opts) {
    this.hp -= dmg; this.quiet = 0;
    const a = opts.ang || 0, k = 0.5 + (opts.tier || 1) * 0.4;
    this.leanV += Math.cos(a) * k; if (!this.mv) this.spin += Math.sin(a) * k * 1.5;
    Yard.dealt(dmg, 0);
    if (this.hp <= 0) { this.hp = this.maxHp; FX.ring(this.x, this.y, 16, 120, '#9fd0ff', 0.4, 5); }
  }

  update(dt) {
    this.t += dt; this.quiet += dt;
    this.arm += this.spin * dt; this.spin *= Math.exp(-2.2 * dt);
    this.leanV += (-this.lean * 70 - this.leanV * 9) * dt; this.lean += this.leanV * dt;
    if (this.thing || G.boss !== this || !G.yard) { this.pose(); return; }
    // the numbers over it stay up a little longer
    for (const q of FX.texts) if (!q.yard && Math.abs(q.x - this.x) < 160 && Math.abs(q.y - this.y) < 140) { q.yard = true; q.life += 0.7; q.max += 0.7; }
    // broken parts grow back
    for (const k in this.parts) {
      const pt = this.parts[k];
      if (!pt.broken || G.simTime < pt.back) continue;
      pt.broken = false; pt.hp = pt.max;
      const at = this.partAt(k);
      FX.ring(at.x, at.y, 8, 60, '#ffd75a', 0.35, 4); Sfx.play('chainIn');
    }
    // left alone, its health fills again
    if (this.quiet > YARD.refill && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * dt * 1.5);
    if (this.down) { if (this.t >= this.downFor) { this.state = 'idle'; this.t = 0; this.stagger = 0; this.cd = 1; } }
    else if (this.quiet > 3 && this.stagger > 0) this.stagger = Math.max(0, this.stagger - 25 * dt);
    // the chain he is caught in: did he break out of it?
    const P = G.player;
    if (this.held && P.wrap !== this.held) { if (this.held.n <= 0) Yard.note('broke'); this.held = null; }
    if (!this.down) this.step(dt);
    this.pose();
  }

  // What it does, by the slate's setting
  step(dt) {
    const mode = Yard.mode, P = G.player, M = this.mv;
    if (!M) {
      if (mode === 'still' || mode === 'crowd' || P.wrap || (this.cd -= dt) > 0) return;
      if (['swing', 'blue', 'grab'].includes(mode) && this.parts.arm.broken) return;
      const ang = angTo(this, P);
      if (mode === 'swing' || mode === 'blue') this.mv = { k: 'swing', t: 0, ang, tell: YARD.swing.tell, blue: mode === 'blue', from: this.arm };
      else if (mode === 'floor') this.mv = { k: 'floor', t: 0, ang, tell: YARD.floor.tell, shape: this.floorShape(ang) };
      else if (mode === 'grab') this.mv = { k: 'grab', t: 0, ang, tell: YARD.grab.tell, from: this.arm, reach: 0 };
      if (this.mv) { this.spin = 0; Sfx.play('tell'); }
      return;
    }
    M.t += dt;
    if (M.k === 'swing') this.swingStep(M, P);
    else if (M.k === 'floor') this.floorStep(M, P);
    else this.grabStep(M, P);
  }

  swingStep(M, P) {
    const S = YARD.swing;
    if (M.t < M.tell) {
      // it winds back, following him a little, and trembles as it holds
      if (M.t < M.tell - 0.15) M.ang = turnToward(M.ang, angTo(this, P), 2.2 * STEP);
      this.arm = lerpA(M.from, M.ang - 1.7, smooth(clamp(M.t / 0.45, 0, 1))) + Math.sin(M.t * 40) * 0.035 * (M.t / M.tell);
      if (M.blue && !M.flashed && M.t >= M.tell - S.blue) { M.flashed = true; Sfx.play('blink'); }
    } else if (M.t < M.tell + S.sweep) {
      const k = (M.t - M.tell) / S.sweep;
      this.arm = M.ang - 1.7 + smooth(k) * 3.4;
      if (!M.hit && k >= 0.4) { M.hit = true; this.strike(M, P); }
      const J = this.rig.J;
      if (J && Math.random() < 0.5) FX.dust(J.tip.x, J.tip.y, 1, this.arm + Math.PI / 2, { speed: 120, size: 6, life: 0.3 });
    } else if (M.t < M.tell + S.sweep + 0.45) this.arm = M.ang + 1.7 + Math.sin((M.t - M.tell - S.sweep) * 9) * 0.12 * (1 - (M.t - M.tell - S.sweep) / 0.45);
    else { this.mv = null; this.cd = S.every - M.tell - S.sweep - 0.45; this.spin = -1.5; }
  }
  // Everyone in the arc is hit. For him: a perfect dodge counts one more in a row, anything else starts again.
  strike(M, P) {
    const S = YARD.swing, shape = Shape.cone(this.x, this.y, M.ang, S.span, S.r), dmg = P.maxHp * S.dmg;
    Sfx.play('swingHeavy');
    let res;
    for (const t of hostilesOf('foe')) {
      if (t.dead || !Shape.hits(shape, t)) continue;
      const r = t.takeHit(dmg, this, { ang: M.ang, counterable: M.blue, tier: 2 });
      if (t === P) res = r || 'none';
    }
    if (res) Yard.swung(!!M.dodged);
  }

  floorShape(ang) {
    const P = G.player;
    this.kind = (this.kind + 1 + Math.floor(Math.random() * 3)) % 4;   // (never the same one twice)
    return [
      () => Shape.circle(P.x, P.y, 125),
      () => Shape.cone(this.x, this.y, ang, 1.3, 420),
      () => Shape.lane(this.x, this.y, ang, 600, 130),
      () => Shape.band(this.x, this.y, ang, TAU, 170, 400),
    ][this.kind]();
  }
  floorStep(M, P) {
    const F = YARD.floor;
    this.arm = lerpA(this.arm, M.ang, 0.06);
    if (M.t < M.tell) return;
    const s = M.shape, dmg = P.maxHp * F.dmg;
    let got = false, his = false;
    for (const t of hostilesOf('foe')) {
      if (t.dead || !Shape.hits(s, t)) continue;
      const r = t.takeHit(dmg, this, { ang: angTo({ x: s.x, y: s.y }, t), tier: 2 });
      if (t === P) { his = true; got = r === 'hit'; }
    }
    Yard.read(!(his && got));
    Sfx.play('slam'); Cam.shake(5, 0.2);
    if (s.k === 'circle' || s.k === 'band') FX.ring(s.x, s.y, s.k === 'band' ? s.r0 : 10, s.r, '#ff8a5a', 0.35, 6);
    else for (let i = 0; i < 8; i++) { const d = (i + 0.5) / 8 * (s.len || s.r); FX.dust(s.x + Math.cos(s.ang) * d, s.y + Math.sin(s.ang) * d, 2, s.ang, { speed: 140, size: 9, life: 0.5 }); }
    this.mv = null; this.cd = F.every - F.tell;
  }

  grabStep(M, P) {
    const Gb = YARD.grab;
    if (M.t < M.tell) {
      if (M.t < M.tell - 0.15) M.ang = turnToward(M.ang, angTo(this, P), 3 * STEP);
      this.arm = lerpA(M.from, M.ang, smooth(clamp(M.t / 0.3, 0, 1)));
      return;
    }
    this.arm = M.ang;
    const k = (M.t - M.tell) / Gb.fly;
    if (!M.out) {
      M.reach = Gb.len * Math.min(1, k);
      if (!M.sent) { M.sent = true; Sfx.play('chainOut'); }
      // the hook catches him if he is in its lane, up to where it has reached
      const lane = Shape.lane(this.x, this.y, M.ang, M.reach, Gb.w);
      if (!M.tried && !P.dead && Shape.hits(lane, P)) {
        M.tried = true;
        const r = P.takeHit(P.maxHp * Gb.dmg, this, { ang: M.ang, tier: 1 });
        if (r === 'hit' && !P.wrap) {
          P.snagged(Gb.n, Gb.hold);
          const w = P.wrap;
          if (w) { w.q.dead = true; w.q = new YardChain(P, Gb.hold, this); G.projectiles.push(w.q); this.held = w; }
          Yard.note('grab');
          M.out = true; M.back = M.t;
        }
      }
      if (k >= 1 && !M.out) { M.out = true; M.back = M.t; }
      return;
    }
    // the chain is drawn back in (or holds him, until he is out of it)
    if (this.held && P.wrap === this.held) { M.reach = dist(this, P); return; }
    M.reach = Math.max(0, M.reach - Gb.len / 0.25 * STEP);
    if (M.reach <= 0) { this.mv = null; this.cd = Gb.every - Gb.tell - Gb.fly; Sfx.play('chainIn'); }
  }

  // ---- drawing

  drawGround(ctx) {
    const M = this.mv;
    if (!M || this.thing) return;
    if (M.k === 'swing' && M.t < M.tell) Shape.draw(ctx, Shape.cone(this.x, this.y, M.ang, YARD.swing.span, YARD.swing.r), M.t / M.tell, M.blue ? '90,170,255' : undefined);
    if (M.k === 'floor' && M.t < M.tell) Shape.draw(ctx, M.shape, M.t / M.tell);
    if (M.k === 'grab' && M.t < M.tell) Shape.draw(ctx, Shape.lane(this.x, this.y, M.ang, YARD.grab.len, YARD.grab.w), M.t / M.tell);
  }
  draw(ctx) {
    const li = (this.lit && this.lit.light) || { shade: 0, L: 0, R: 0 }, M = this.mv;
    const blue = M && M.k === 'swing' && M.blue && M.t < M.tell && M.t >= M.tell - YARD.swing.blue;
    const a = ((Math.round(this.arm / TAU * 48) % 48) + 48) % 48;
    const st = postSprite({ a, lean: this.leanPx, helm: !this.parts.helm.broken, arm: !this.parts.arm.broken, base: !this.parts.base.broken, tint: blue ? 'blue' : '' });
    this.rig.spr = st;
    // (the part just hit shakes, as a boss's do: no flash)
    const shake = Math.max(...Object.values(this.parts).map(pt => Math.abs(partShake(pt, 1)))) * (Math.floor(G.simTime * 60) % 2 ? 1 : -1);
    sprDraw(ctx, st, scrX(this.x, this.y) + shake / ART_S, scrY(this.x, this.y), { shade: li.shade, rimL: li.L, rimR: li.R });
    // the hook on its chain, on its way out or back
    if (M && M.k === 'grab' && M.reach > 0 && !(this.held && G.player.wrap === this.held)) {
      const J = this.rig.J, L = PixLayer.begin(ctx), end = { x: this.x + Math.cos(M.ang) * M.reach, y: this.y + Math.sin(M.ang) * M.reach };
      const x0 = Math.round(scrX(J.tip.x, J.tip.y) * ART_S), y0 = Math.round(scrY(J.tip.x, J.tip.y, J.tip.u) * ART_S), x1 = Math.round(scrX(end.x, end.y) * ART_S), y1 = Math.round(scrY(end.x, end.y, 40) * ART_S);
      yardChainLine(L, x0, y0, x1, y1);
      L.oval(x1, y1, 2.5, 2.5, packRGB(60, 20, 18)); L.dot(x1 - 1, y1 - 1, packRGB(220, 120, 100));
      L.end();
    }
  }
}

// A chain in pixels: links of two tones, from (x0, y0) to (x1, y1) in art pixels
function yardChainLine(L, x0, y0, x1, y1) {
  const at = L.line(x0, y0, x1, y1, packRGB(40, 14, 14));
  L.line(x0, y0 - 1, x1, y1 - 1, packRGB(170, 52, 44), 2);
  L.line(x0, y0 - 1, x1, y1 - 1, packRGB(230, 140, 120), 2, 2);
  return at;
}

// The post's chain, round him: he gets out of it the way he gets out of silk (player/kit.js), a press at a time
class YardChain extends Snare {
  constructor(e, t, post) { super(e, t); this.post = post; this.cols = ['#ffd2c4', '#c8342c', '#3a0c0c']; this.snd = 'chainIn'; }
  draw(ctx) {
    const L = PixLayer.begin(ctx), e = this.e, X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, e.z || 0) * ART_S), R = Math.round(e.r * 1.2 * ART_S) + 3;
    const n = Math.max(1, Math.ceil((this.strands || 6) / 2));
    for (let i = 0; i < n; i++) {
      const h = 8 + i * 9;
      for (let j = 0; j < 28; j++) {
        const a = j / 28 * TAU, x = X + Math.round(Math.cos(a) * R), y = Y - h + Math.round(Math.sin(a) * R * 0.4);
        L.dot(x, y, j % 2 ? packRGB(170, 52, 44) : Math.sin(a) > 0 ? packRGB(230, 140, 120) : packRGB(70, 22, 20));
      }
    }
    const J = this.post && this.post.rig.J;
    if (J) yardChainLine(L, Math.round(scrX(J.tip.x, J.tip.y) * ART_S), Math.round(scrY(J.tip.x, J.tip.y, J.tip.u) * ART_S), X, Y - 14);
    L.end();
  }
}

// ---------------------------------------------------------------- the slate (the prop by the ring)
HOME_SPR.slate = function () {
  const wood = HRR(...HOME_COL.wood.slice(1)), board = ramp('#2a2e36', 0.25, 0.5), chalk = PK('#c8ccd4');
  prBegin(-20, -52, 20, 4);
  for (const s of [-1, 1]) { prPart(); prCap(HP(s * 12, 2), HP(s * 9, -46), 1.6, 1.4, wood); }
  prPart(); prPoly([HP(-14, -16), HP(14, -16), HP(13, -48), HP(-13, -48)], wood, 0.4);
  prPart(); prPoly([HP(-12, -18), HP(12, -18), HP(11, -46), HP(-11, -46)], board, 0.2);
  for (let i = 0; i < 6; i++) { const y = -43 + i * 4; prLine(HP(-8, y), HP(-3 + (i * 3) % 7, y), chalk); prDot(HP(7, y), chalk); }
  prPart(); prPoly([HP(-15, -16), HP(15, -16), HP(15, -14), HP(-15, -14)], wood, 0.6);
  prDot(HP(5, -17), chalk); prDot(HP(6, -17), chalk);
  return sprKeep({}, true, null, '#ffb468');
};
const YARD_SLATE = { ax: 492, ay: 446 };

// ---------------------------------------------------------------- the yard

const Yard = {
  post: null,          // the post in the room (a new one each time home is built)
  mode: 'still',       // what it does
  call: null,          // a monster called into the ring: { id, waves, wave, delay }
  demo: null,          // a move being shown on him: { clip, t, go }

  d(e) { const R = yardRing(); return Math.hypot((e.x - R.x) / R.rx, (e.y - R.y) / R.ry); },
  keep(e, lim) { const R = yardRing(), d = this.d(e); if (d > lim) { e.x = R.x + (e.x - R.x) / d * lim; e.y = R.y + (e.y - R.y) / d * lim; } },
  // a point in the ring: ang round it, k of the way out
  at(ang, k) { const R = yardRing(); return { x: R.x + Math.cos(ang) * R.rx * k, y: R.y + Math.sin(ang) * R.ry * k }; },

  // Home has been built (world/home.js): the post stands in it, and the slate by the ring
  make(room) {
    this.post = new TrainingPost(hx(276), hy(470));
    room.things.push(this.post);
    this.call = null; this.demo = null;
    return this.post;
  },

  // He has walked into the ring (or the slate put him there: at)
  enter(at) {
    const s = G.save, room = Hub.room, p = G.player, q = this.post;
    if (!room || !q || G.yard) return;
    Talk.end(); GatePicker.close(); LowGate.close(); Hub.win = false;
    G.yard = { t: 0, log: [], best: { dmg: 0, stg: 0 }, streak: 0, top: 0, counters: 0, parts: 0, broke: 0, grabs: 0, read: 0, shapes: 0, fins: [], sigs: 0, raised: 0, fast: false, staggers: 0 };
    s.yard = (s.yard || 0) + 1; writeSave();
    G.state = 'run'; G.sub = 'play'; simAcc = 0;
    G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false, counters: 0, parts: 0, ...Run.fresh(), red: false };
    Object.assign(G, { results: null, trans: null, cine: null, lvlBanner: 0, lockInput: false, hitstop: 0, slowT: 0, impact: null, wheel: null, fKey: null, tokens: 0, fade: 0 });
    Object.assign(G, { projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [] });
    Grave.clear();
    if (at) { p.place(at.x, at.y, angTo(at, q)); p.px = p.x; p.py = p.y; FX.dust(p.x, p.y, 6, null, { speed: 120, size: 7 }); }
    p.recalc(); p.hp = p.hpLag = p.maxHp; p.mp = p.maxMp; p.potions = 3; p.state = 'move'; p.buf = null;
    // his weapon comes out
    Sfx.play('chDraw');
    FX.ring(p.x, p.y, 10, 80, '#9fd0ff', 0.3, 4);
    // his shadows come into the ring with him, ready to fight
    for (const a of G.allies) shadeBurst(a.x, a.y, 10, 50, a.r);
    G.allies = [];
    fielded(s).forEach((sh, k) => { const side = k % 2 ? 1 : -1, w = spawnWolf(sh.type, p.x + side * (70 + Math.floor(k / 2) * 56), p.y + 30, 'ally', sh.grade, sh); this.keep(w, 0.92); });
    // the post comes out of the room's things to be fought
    room.things = room.things.filter(t => t !== q);
    q.wake(p);
    G.enemies = [q]; G.boss = q;
    this.call = null;
    this.setMode(this.mode);
  },

  // He has walked out: his weapon goes away, he is healed, and his shadows walk with him again
  leave() {
    const p = G.player, room = Hub.room, q = this.post;
    if (!G.yard) return;
    this.call = null; this.demo = null; Slate.close();
    if (p.wrap) p.freed();
    G.yard = null; G.boss = null;
    for (const e of [...G.enemies, ...G.allies]) if (e !== q && !e.dead) shadeBurst(e.x, e.y, 10, 50, e.r || 18);
    Object.assign(G, { enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, fKey: null, hitstop: 0, slowT: 0, impact: null, lockInput: false, toast: null });
    Grave.clear();
    if (q) { q.rest(); if (room && !room.things.includes(q)) room.things.push(q); }
    Object.assign(p, { state: 'move', buf: null, leap: null, z: 0, kx: 0, ky: 0, pips: 0 });
    p.recalc(); p.hp = p.hpLag = p.maxHp; p.mp = p.maxMp;
    for (const id in p.cd) p.cd[id] = 0;
    G.state = 'hub'; G.sub = 'view'; simAcc = 0;
    G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 };
    Sfx.play('vaelSheathe');
    Hub.sync(false);
  },

  setMode(id) {
    this.mode = id;
    const q = this.post;
    if (!G.yard || !q) return;
    if (this.call) this.endCall();
    if (id !== 'crowd') this.clearFoes();
    if (q.mv) { q.mv = null; q.cd = 1; }
    if (G.player.wrap) G.player.freed();
    q.held = null; G.hazards = [];
  },
  // The cooldowns ready, his mana and Authority full, his pips empty (the slate's RESET)
  reset() {
    const p = G.player;
    for (const id in p.cd) p.cd[id] = 0;
    p.mp = p.maxMp; p.pips = 0;
    if (hasCrown(G.save)) p.auth = AUTH.max;
    p.dashCd = 0; p.dashN = dashMax();
    Sfx.play('learn'); FX.ring(p.x, p.y, 10, 90, '#7fe0ff', 0.4, 5);
  },
  clearFoes() {
    for (const e of G.enemies) if (e !== this.post && !e.dead) { if (e.releaseToken) e.releaseToken(); e.dead = true; shadeBurst(e.x, e.y, 8, 50, e.r || 18); }
    G.enemies = G.enemies.filter(e => !e.dead);
  },

  // ---- a monster called into the ring, wave after wave, while the post stands out of it
  callBeast(id) {
    const c = yardCalls().find(q => q.id === id), q = this.post;
    if (!c || !G.yard) return;
    this.clearFoes();
    if (q.mv) q.mv = null;
    if (G.player.wrap) G.player.freed();
    q.rest(); q.thing = true;
    G.enemies = G.enemies.filter(e => e !== q); G.boss = null;
    if (!Hub.room.things.includes(q)) Hub.room.things.push(q);
    this.call = { id, waves: c.waves, wave: -1, delay: 0.6 };
  },
  callStep(dt) {
    const C = this.call;
    if (G.enemies.some(e => !e.dead && e.team === 'foe')) return;
    if ((C.delay -= dt) > 0) return;
    if (C.wave >= C.waves.length - 1) { G.toast = { text: `${mobName(C.id).toUpperCase()}: EVERY WAVE BEATEN`, t: 3.5 }; this.endCall(); return; }
    C.wave++; C.delay = 1;
    const p = G.player, R = yardRing(), a0 = Math.atan2((R.y - p.y) / R.ry, (R.x - p.x) / R.rx), list = C.waves[C.wave].flatMap(([t, n]) => Array(n).fill(t));
    list.forEach((t, k) => { const at = this.at(a0 + (k - (list.length - 1) / 2) * 0.32, 0.7); spawnWolf(t, at.x, at.y, 'foe', 0); });
  },
  endCall() {
    const q = this.post;
    this.call = null;
    this.clearFoes();
    Hub.room.things = Hub.room.things.filter(t => t !== q);
    q.wake(G.player);
    G.enemies.push(q); G.boss = q;
  },

  // ---- the crowd: small enemies he has met, coming in from the edge of the ring as fast as he cuts them down
  crowdStep(dt) {
    const left = G.enemies.filter(e => e !== this.post && !e.dead).length;
    if (left >= YARD.crowd.n || (this.crowdT = (this.crowdT || 0) - dt) > 0) return;
    this.crowdT = YARD.crowd.every;
    const met = new Set(metTypes(G.save).map(c => c.id)), kinds = HORDE_TYPES.filter(t => met.has(t)), p = G.player;
    let at;
    for (let i = 0; i < 8; i++) { at = this.at(rand(TAU), 0.88); if (dist(at, p) > 220) break; }
    const w = spawnWolf(pick(kinds.length ? kinds : ['fangling']), at.x, at.y, 'foe', 0);
    w.yardCrowd = true;
  },

  // ---- every step in the ring (game.js: roomLogic)
  logic(dt) {
    const Y = G.yard, p = G.player, q = this.post;
    Y.t += dt;
    for (const P of Hub.room.people) P.update(dt, p);
    // walking out of the ring is leaving it; anything else (a blow, a dash) keeps him in
    const d = this.d(p);
    if (d > 1) {
      const R = yardRing(), nx = (p.x - R.x) / (R.rx * R.rx), ny = (p.y - R.y) / (R.ry * R.ry), m = p.mv || { x: 0, y: 0 };
      if (!this.demo && !p.wrap && p.state === 'move' && (m.x * nx + m.y * ny) / (Math.hypot(nx, ny) || 1) > 0.3) { this.leave(); return; }
      this.keep(p, 1);
    }
    for (const e of [...G.enemies, ...G.allies]) if (e !== q && !e.dead && !((e.z || 0) > 60)) this.keep(e, 0.94);
    if (this.call) this.callStep(dt);
    else if (this.mode === 'crowd') this.crowdStep(dt);
    // what the readouts show is only kept for a few seconds
    Y.log = Y.log.filter(l => G.simTime - l[0] < YARD.window);
    const now = this.rates();
    Y.best.dmg = Math.max(Y.best.dmg, now.dmg); Y.best.stg = Math.max(Y.best.stg, now.stg);
    this.drills();
  },
  // damage and stagger a second, over the last few seconds
  rates() {
    const Y = G.yard, k = 1 / Math.min(YARD.window, Math.max(1, Y.t));
    let dmg = 0, stg = 0;
    for (const l of Y.log) { dmg += l[1]; stg += l[2]; }
    return { dmg: dmg * k, stg: stg * k };
  },
  dealt(dmg, stg) { if (G.yard) G.yard.log.push([G.simTime, dmg, stg]); },
  swung(dodged) { const Y = G.yard; if (!Y) return; Y.streak = dodged ? Y.streak + 1 : 0; Y.top = Math.max(Y.top, Y.streak); if (dodged && Y.streak > 1) FX.text(G.player.x, G.player.y, `${Y.streak} IN A ROW`, '#9fd0ff', 16, 130); },
  read(ok) { const Y = G.yard; if (!Y) return; Y.shapes++; if (ok) Y.read++; },
  note(what, v) {
    const Y = G.yard;
    if (!Y) return;
    if (what === 'part') Y.parts++;
    else if (what === 'counter') Y.counters++;
    else if (what === 'grab') Y.grabs++;
    else if (what === 'broke') Y.broke++;
    else if (what === 'sig') Y.sigs++;
    else if (what === 'raised') Y.raised++;
    else if (what === 'stagger') { Y.staggers++; if (v <= YARD.breakIn) Y.fast = true; FX.text(this.post.x, this.post.y, `FULL IN ${v.toFixed(1)} S`, '#ffe07a', 16, 150); }
    else if (what === 'fin' && !Y.fins.includes(v)) Y.fins.push(v);
  },

  // ---- Brannoch's drills: 20 salt each, once; all six, a title and a word from him
  drills() {
    const s = G.save, Y = G.yard, done = s.drills || (s.drills = {});
    for (const D of DRILLS) {
      if (done[D.id] || D.got(Y) < D.need()) continue;
      done[D.id] = 1;
      addMat(s, 'salt', YARD.salt);
      G.toast = { text: `DRILL DONE: ${D.name.toUpperCase()}   +${YARD.salt} GRAVE SALT`, t: 4 };
      Sfx.play('salt'); Sfx.play('learn');
      FX.text(G.player.x, G.player.y, `+${YARD.salt} SALT`, '#ffd88a', 20, 150);
      if (drillsDone(s) === DRILLS.length) {
        s.titles = s.titles || [];
        if (!s.titles.includes(YARD.title)) s.titles.push(YARD.title);
        G.toast = { text: `ALL SIX DRILLS. TITLE EARNED: ${YARD.title.toUpperCase()}`, t: 6 };
      }
      writeSave();
    }
  },

  // ---- the move slate shows a move on him: a short clip of presses, as the showcase plays them (js/showcase.js)
  show(clip) {
    if (!G.yard) this.enter(this.at(0, 0.45));
    if (!G.yard) return;
    Slate.close();
    this.demo = { clip, t: 0, go: false };
  },
  clipOf(c) {
    const n = chainMax(), L = i => [0.12 + i * 0.19, 'light'];
    if (c === 'chain') return { cycle: 0.4 + n * 0.19 + 0.6, ev: [...Array(n)].map((_, i) => L(i)) };
    if (c === 'dash') return { cycle: 1.3, ev: [[0.15, 'dash']], side: true };
    if (c.fin !== undefined) return { cycle: 0.4 + c.fin * 0.19 + 1.1, ev: [...[...Array(c.fin)].map((_, i) => L(i)), [0.14 + c.fin * 0.19, 'smash']] };
    if (c.slot !== undefined) return { cycle: 2, ev: [[0.15, SLOT_KEYS[c.slot].toLowerCase()]] };
    return { cycle: 1, ev: [] };
  },
  // Takes the place of his own presses while a move is shown. Any press of his own stops it.
  demoCtrl(c) {
    const D = this.demo, p = G.player, q = this.post;
    if (c.mx || c.my || c.light || c.smash || c.dash || SLOT_KEYS.some(k => c[k.toLowerCase()])) { this.demo = null; return c; }
    const out = { mx: 0, my: 0, aim: { x: q.x, y: q.y }, held: [] };
    // first he walks up to the post
    if (!D.go) {
      const dd = dist(p, q);
      if (dd > 135 && D.t < 2) { out.mx = (q.x - p.x) / dd; out.my = (q.y - p.y) / dd; D.t += STEP; return out; }
      D.go = true; D.t = 0;
      const id = D.clip.slot !== undefined && G.save.loadout[D.clip.slot];
      if (id) p.cd[id] = 0;
      p.mp = p.maxMp; p.pips = 0;
    }
    const C = this.clipOf(D.clip), t0 = D.t, t1 = (D.t += STEP);
    for (const [at, key] of C.ev) if (at > t0 && at <= t1) out[key] = true;
    if (C.side && t1 > 0.1 && t1 < 0.3) { const a = angTo(p, q) + Math.PI / 2; out.mx = Math.cos(a); out.my = Math.sin(a); }
    if (t1 >= C.cycle) this.demo = null;
    return out;
  },

  // ---- in the ring, at the right: what it does, the readouts, and the drills not yet done
  hud() {
    const Y = G.yard, s = G.save, kb = G.keysBox, w = 344, x = VW - 24 - w, now = this.rates(), lines = [];
    const M = POST_MODES.find(m => m[0] === this.mode);
    if (this.call) { const C = this.call; lines.push([`CALLED: ${mobName(C.id).toUpperCase()}`, '#ffffff'], [`WAVE ${Math.max(1, C.wave + 1)} / ${C.waves.length}`, '#a4bce4']); }
    else {
      lines.push([`THE POST: ${M[1]}`, '#ffffff']);
      lines.push([`DAMAGE A SECOND  ${Math.round(now.dmg)}   BEST ${Math.round(Y.best.dmg)}`, '#ffd88a']);
      lines.push([`STAGGER A SECOND  ${now.stg.toFixed(1)}   BEST ${Y.best.stg.toFixed(1)}`, '#ffe07a']);
      if (this.mode === 'swing' || this.mode === 'blue') lines.push([`PERFECT DODGES IN A ROW  ${Y.streak}   BEST ${Y.top}`, '#9fd0ff']);
      if (this.mode === 'blue') lines.push([`COUNTERS  ${Y.counters}`, '#6ab8ff']);
      if (this.mode === 'floor') lines.push([`SHAPES READ  ${Y.read} / ${Y.shapes}`, '#ff9a7a']);
      if (this.mode === 'grab') lines.push([`BROKE OUT  ${Y.broke} / ${Y.grabs}`, '#ff9a7a']);
      if (this.mode === 'crowd') lines.push([`RAISED WITH GRAVECALL  ${Y.raised}`, '#c8b4ff']);
    }
    const todo = DRILLS.filter(D => !(s.drills || {})[D.id]);
    if (todo.length) { lines.push(['', '']); lines.push(['DRILLS', '#8fb4e8']); for (const D of todo) lines.push([`${D.name.toUpperCase()}  ${D.show ? D.show(Y) : `${Math.min(D.got(Y), D.need())} / ${D.need()}`}`, '#cfe2ff']); }
    const y = (kb ? kb.y + kb.h : 22) + 12, h = 26 + lines.length * 19 + 22;
    slab(x, y, w, h);
    lines.forEach(([t, c], i) => txt(t, x + 14, y + 26 + i * 19, 11, c, 'left', 700, 1));
    txt(`ESC: THE SLATE  ·  WALK OUT TO LEAVE`.replace('  ·  ', ' · '), x + 14, y + h - 12, 9, '#7f94bc', 'left', 700, 1);
  },
};

// ---------------------------------------------------------------- the slate window

const SLATE_TABS = [['post', 'THE POST'], ['call', 'CALL'], ['moves', 'MOVES'], ['drills', 'DRILLS']];
const Slate = {
  on: false, tab: 'post',
  open(tab) { this.on = true; if (tab) this.tab = tab; if (G.state === 'run' && G.yard) G.sub = 'slate'; Sfx.play('ui'); },
  close() { if (!this.on) return; this.on = false; if (G.state === 'run' && G.sub === 'slate') G.sub = 'play'; },
  update() {
    if (Bind.menu('back') || Bind.pressed('status')) { Bind.eatMenu('back'); Bind.eat('status'); this.close(); Sfx.play('ui', 0.5); return; }
    const i = SLATE_TABS.findIndex(t => t[0] === this.tab);
    if (Bind.menu('left', true)) { this.tab = SLATE_TABS[(i + SLATE_TABS.length - 1) % SLATE_TABS.length][0]; Sfx.play('ui', 0.4); }
    if (Bind.menu('right', true)) { this.tab = SLATE_TABS[(i + 1) % SLATE_TABS.length][0]; Sfx.play('ui', 0.4); }
  },

  draw() {
    const W = 900, H = 580, X = (VW - W) / 2, Y = (VH - H) / 2 - 6, inRing = !!G.yard;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.62)');
    panel(X, Y, W, H, 'THE SLATE');
    SLATE_TABS.forEach(([id, label], i) => { if (btn(X + 30 + i * 136, Y + 60, 130, 34, label, { size: 12, gap: 1, active: this.tab === id })) this.tab = id; });
    if (btn(X + W - 140, Y + H - 54, 116, 36, 'CLOSE', { size: 13 })) { this.close(); return; }
    txt(inRing ? 'ESC: BACK TO THE RING' : 'STEP INTO THE RING TO TRAIN. NOTHING IN IT IS EARNED, AND YOU CAN\'T DIE THERE', X + 30, Y + H - 30, 10, '#7f94bc', 'left', 700, 1);
    const by = Y + 112;
    ({ post: () => this.drawPost(X, by, W), call: () => this.drawCall(X, by, W), moves: () => this.drawMoves(X, by, W), drills: () => this.drawDrills(X, by, W) }[this.tab] || (() => {}))();
  },

  drawPost(X, y, W) {
    const modes = POST_MODES.filter(([id]) => postShown(G.save, id));
    modes.forEach(([id, name, what, teach], i) => {
      const yy = y + i * 50, on = Yard.mode === id;
      if (btn(X + 30, yy, W - 60, 44, '', { active: on })) { Yard.setMode(id); if (G.yard) this.close(); }
      txt(name, X + 50, yy + 28, 14, on ? '#ffffff' : '#dcecff', 'left', 700, 2);
      txt(what, X + 160, yy + 20, 12, '#cfe2ff', 'left', 600, 0);
      txt(`TEACHES: ${teach.toUpperCase()}`, X + 160, yy + 37, 10, '#8fb4e8', 'left', 700, 1);
    });
    const yy = y + modes.length * 50 + 8;
    txt(`Its health fills again, broken parts grow back in ${YARD.regrow} s, and a full stagger bar holds it down ${YARD.down} s.`, X + 34, yy + 16, 11, '#a4bce4', 'left', 600, 0);
    if (G.yard) {
      const Yd = G.yard;
      txt(`BEST SINCE YOU STEPPED IN:  ${Math.round(Yd.best.dmg)} DAMAGE A SECOND   ${Yd.best.stg.toFixed(1)} STAGGER A SECOND`, X + 34, yy + 40, 11, '#ffd88a', 'left', 700, 1);
      if (btn(X + W - 300, yy + 50, 260, 34, 'RESET', { size: 13 })) { Yard.reset(); this.close(); }
      tipFor(X + W - 300, yy + 50, 260, 34, () => [['Reset', 'title'], ['Every cooldown ready, your mana full, your pips empty.'], [hasCrown(G.save) ? 'Your Authority full.' : 'Authority comes with the crown.', 'num']]);
    }
  },

  drawCall(X, y, W) {
    const list = metTypes(G.save), cols = 3, cw = (W - 60 - (cols - 1) * 10) / cols, ch = 50;
    txt('Call any kind you have killed into the ring: two or three waves, against your own build.', X + 34, y + 4, 12, '#cfe2ff', 'left', 600, 0);
    if (!list.length) { txt('NOTHING YET. KILL SOMETHING IN A GATE FIRST', X + W / 2, y + 120, 14, '#8a9cc0', 'center', 700, 2); return; }
    list.forEach((c, i) => {
      const cx = X + 30 + (i % cols) * (cw + 10), cy = y + 22 + Math.floor(i / cols) * (ch + 8);
      if (btn(cx, cy, cw, ch, '', { active: Yard.call && Yard.call.id === c.id })) { if (!G.yard) Yard.enter(Yard.at(0, 0.45)); Yard.callBeast(c.id); this.close(); }
      txt(mobName(c.id).toUpperCase(), cx + 14, cy + 22, 12, '#ffffff', 'left', 700, 1);
      txt(`${mobGate(c.id).toUpperCase()}  ·  ${c.waves.length} WAVES`, cx + 14, cy + 39, 9, '#8fb4e8', 'left', 700, 0);
    });
  },

  // Everything he can do right now, with his own keys: picking SHOW plays it on him in the ring
  moves() {
    const s = G.save, n = chainMax(), L = [], lights = LONGSWORD.lights.slice(0, n);
    L.push({ key: Bind.label('light'), name: 'LIGHT ATTACK', nums: `UP TO ${n} IN A ROW  ·  DAMAGE ×${lights.map(l => l.mult).join(' ×')}`, tip: `${G.settings.holdChain !== false ? 'Hold to keep swinging.' : 'Press again to keep swinging.'} Each light attack fills a pip for your heavy attack.`, clip: 'chain' });
    for (let k = 0; k <= n; k++) {
      const a = smashFor(k);
      L.push({ key: Bind.label('heavy'), name: a.name, counter: !!a.counter, nums: `AFTER ${k} LIGHT  ·  DAMAGE ×${a.mult}  ·  STAGGER ${a.stagger}`, tip: `Your heavy attack after ${k} light attack${k === 1 ? '' : 's'}: ${a.mult} times your attack, ${a.stagger} stagger.${a.counter ? ' It can counter.' : ''}`, clip: { fin: k } });
    }
    s.loadout.forEach((id, i) => {
      const S = SKILLS[id];
      if (S) L.push({ key: slotKey(i), name: S.name.toUpperCase(), counter: !!S.counter, nums: `${S.cost} MANA  ·  ${S.cd} S COOLDOWN`, tip: S.line + (S.counter ? ' It can counter.' : ''), clip: { slot: i } });
    });
    L.push({ key: Bind.label('dash'), name: 'DASH', nums: dashMax() > 1 ? `${dashMax()} IN A ROW` : 'DODGE AS A BLOW LANDS', tip: 'Dash just as a blow lands for a perfect dodge: time slows, your chain is kept and the foe is staggered.', clip: 'dash' });
    L.push({ key: '', name: 'COUNTER', counter: true, nums: 'A MARKED MOVE, ON A BLUE FLASH', tip: 'A move marked with a blue diamond counters: land it from in front while something flashes blue. Try it on the post set to BLUE.', clip: { fin: 1 } });
    return L;
  },
  drawMoves(X, y, W) {
    const L = this.moves(), rh = Math.min(30, Math.floor(400 / L.length));
    L.forEach((m, i) => {
      const yy = y + i * rh;
      rowPlate(X + 30, yy, W - 60, rh - 4, i % 2 ? 'blue' : 'violet');
      txt(m.key, X + 46, yy + rh / 2 + 3, txtWidth(m.key, 11) > 70 ? 9 : 11, '#7fe0ff', 'left', 800, 0);
      if (m.counter) diamond(X + 136, yy + rh / 2 - 2, 3, '#6ab8ff');
      txt(m.name, X + 148, yy + rh / 2 + 3, 11, '#ffffff', 'left', 700, 1);
      txt(m.nums, X + 370, yy + rh / 2 + 3, 10, '#a4bce4', 'left', 700, 0);
      tipFor(X + 30, yy, W - 160, rh - 4, () => [[m.name[0] + m.name.slice(1).toLowerCase(), 'title'], [m.tip]]);
      if (btn(X + W - 120, yy, 86, rh - 4, 'SHOW', { size: 10 })) Yard.show(m.clip);
    });
  },

  drawDrills(X, y, W) {
    const s = G.save, done = s.drills || {}, n = drillsDone(s);
    txt(`Brannoch's drills. Each pays ${YARD.salt} Grave Salt, once. All six earn a title.`, X + 34, y + 4, 12, '#cfe2ff', 'left', 600, 0);
    DRILLS.forEach((D, i) => {
      const yy = y + 20 + i * 58, ok = !!done[D.id];
      rowPlate(X + 30, yy, W - 60, 52, ok ? 'gold' : 'blue');
      txt(ok ? 'DONE' : 'OPEN', X + 50, yy + 31, 11, ok ? '#ffd75a' : 'rgba(160,180,210,0.6)', 'left', 800, 2);
      txt(D.name.toUpperCase(), X + 120, yy + 22, 14, ok ? '#ffd75a' : '#ffffff', 'left', 700, 2);
      txt(D.say(), X + 120, yy + 41, 11, 'rgba(200,220,255,0.85)', 'left', 600, 0);
      const Y = G.yard;
      txt(ok ? 'PAID' : Y ? (D.show ? D.show(Y) : `${Math.min(D.got(Y), D.need())} / ${D.need()}`) : `+${YARD.salt} SALT`, X + W - 50, yy + 22, 12, ok ? 'rgba(255,215,90,0.7)' : '#ffd88a', 'right', 700, 1);
    });
    const ty = y + 20 + DRILLS.length * 58 + 16;
    txt(n === DRILLS.length ? `TITLE: ${YARD.title.toUpperCase()}` : `${n} OF ${DRILLS.length} DONE`, X + W / 2, ty, 13, n === DRILLS.length ? '#ffd75a' : '#8fb4e8', 'center', 700, 2);
  },
};

// ---------------------------------------------------------------- hooks into the rest of the game

// The move slate's clips are played through his own controls (game.js: readCtrl)
const readCtrl0 = readCtrl;
readCtrl = function () { const c = readCtrl0(); return G.yard && Yard.demo ? Yard.demoCtrl(c) : c; };
// He can't die in the ring: his health stops at 1
const takeHit0 = Player.prototype.takeHit;
Player.prototype.takeHit = function (dmg, src, opts) { if (G.yard && this === G.player) dmg = Math.min(dmg, Math.max(0, this.hp - 1)); return takeHit0.call(this, dmg, src, opts); };
// The drills count his heavy attacks landing (player/talents.js), his signatures (shadows/squad.js) and Gravecall (player/grave.js)
const landFinisher0 = Player.prototype.landFinisher;
Player.prototype.landFinisher = function (a) { if (G.yard && G.boss === Yard.post) Yard.note('fin', this.freeSwing ? 4 : this.spent); return landFinisher0.call(this, a); };
const trySignature0 = trySignature;
trySignature = function (w) { const had = !!w.sigNext; trySignature0(w); if (G.yard && had && w.sig) Yard.note('sig'); };
const graveRise0 = Grave.rise;
Grave.rise = function (q) { graveRise0.call(this, q); if (G.yard) Yard.note('raised'); };
