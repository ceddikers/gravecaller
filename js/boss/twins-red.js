'use strict';
// Red Hale and Hollow: the twins in the Red Gallows Yard (world/red.js). What they gain is written only in
// docs/plan/SPOILERS-red-gates.md and the sealed half of plan 14. Everything here runs only when b.red is set, so a
// normal fight is exactly as it was.

// lash: Hale's rope swung across the yard. halves: the split block kicked down two lanes. gap: how much sooner the
// other brother joins in with a move of his own
const TW_RED = {
  lash: { r: 560, span: 2.2, tell: 1.45 },
  halves: { len: 720, w: 74, spread: 0.32, wait: 1.0, slide: 0.42, r: 44 },
  gaff: { len: 380, rel: 0.75 },
  gap: 0.6,
  lamp: [255, 70, 60],
};
Object.assign(TW_BLOWS, {
  rhook: { who: 'hale', dmg: 8, shove: 0, down: false, catch: 'rhaul' },
  rlash: { who: 'hale', dmg: 22, shove: 540, down: true },
  halves: { who: 'hale', dmg: 26, shove: 620, down: true },
});

// ======================================================================== Hale with the rope
// Long Gaff: two swings of the hook, then out along the floor (blue). Caught, he hauls you to his brother, not to himself.
{
  const H = [-70, 0], P = [240, 0], REL = TW_RED.gaff.rel, LEN = TW_RED.gaff.len, ROPE = { ...HALE_IDLE, lgrab: 0, hL: HOOK_FIST };
  twScene('rgaff', {
    name: 'Long Gaff', dur: REL + 1.25, cam: [0, -20], zoom: 1.0,
    hale: { breathe: 0, keys: [
      { t: 0, p: { ...ROPE, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.12, p: { lit: 1, twist: 0.35, turn: 0.1, hL: { f: -14, s: -14, u: -24 } } },
      { t: 0.36, p: { twist: 0.1, lean: 0.1, hL: { f: 8, s: -12, u: -30 } } },
      { t: REL - 0.18, p: { twist: 0.4, lean: 0, hL: { f: -16, s: -13, u: -24 } } },
      { t: REL, p: { twist: -0.35, lean: 0.26, crouch: 6, hL: { f: 30, s: -4, u: -6 } } },
      // hand over hand: the rope comes in
      { t: REL + 0.35, p: { twist: 0.15, lean: -0.18, crouch: 8, hL: { f: 4, s: -10, u: -14 }, hR: { f: 12, s: 6, u: -10 } } },
      { t: REL + 0.6, p: { twist: 0.25, lean: -0.24, crouch: 9, hL: { f: -6, s: -10, u: -12 }, hR: { f: 2, s: 8, u: -16 } } },
      { t: REL + 0.85, p: { twist: 0.1, lean: -0.14, crouch: 6, hL: { f: 10, s: -8, u: -12 }, hR: { f: 14, s: 6, u: -10 }, lit: 0 } },
      { t: REL + 1.25, p: { ...ROPE, x: H[0], y: H[1], face: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [{ t0: 0, t1: REL, s: { k: 'lane', x: H[0], y: H[1], ang: 0, len: LEN, w: 52 }, col: 'blue' }],
    ev: [
      [0.1, () => Sfx.play('twLoop')],
      [REL - 0.02, S => { Sfx.play('twThrow'); S.rope2.set({ A: TwR.hand(S, 'hale', 'L'), B: TwR.fly(S, TwR.hand(S, 'hale', 'L'), () => { const [x, y] = twXY(S, H[0] + LEN, H[1]); return S.caught ? { x: G.player.x, y: G.player.y, u: 28 } : { x, y, u: 3 }; }, REL, 0.22, 10), slack: 0.06, fresh: true, hook: true }); }],
      [REL + 0.24, S => { if (!S.caught) { const [x, y] = twXY(S, H[0] + LEN, H[1]); TwFX.bite({ x, y, u: 2 }); } }],
      [REL + 0.95, S => S.rope2.off()],
    ],
  });
}
// The Long Lash: the whole rope whirled over his head, slowly, then swung flat across the yard from his right to his
// left, the hook on the end of it. Get in close to him, or out past its reach.
{
  const H = [-60, 0], P = [260, 0], AT = TW_RED.lash.tell, R = TW_RED.lash.r, N = 3, SP = TW_RED.lash.span / N, H0 = TW_RED.lash.span / 2;
  const whirl = [];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI * 0.66; whirl.push({ t: 0.2 + i * 0.16, p: { twist: 0.2 + Math.sin(a) * 0.12, turn: 0.1, lean: -0.06, hL: { f: 2 + Math.cos(a) * 9, s: -8 + Math.sin(a) * 8, u: 24 } } }); }
  // the three parts of the sweep land one after another, right to left
  const land = i => AT - 0.24 + i * 0.12;
  twScene('rlash', {
    name: 'The Long Lash', dur: AT + 1.2, cam: [40, -40], zoom: 0.85,
    hale: { breathe: 0, keys: [
      { t: 0, p: { ...HALE_IDLE, lgrab: 0, hL: HOOK_FIST, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.15, p: { lit: 1 } },
      ...whirl,
      // wound back to his right, the rope streaming out behind
      { t: AT - 0.32, p: { crouch: 9, lean: 0.06, twist: 0.95, turn: -0.4, shrug: 0.6, hL: { f: -10, s: 18, u: 4 }, hR: { f: 6, s: 12, u: -12 } } },
      { t: AT, p: { crouch: 8, lean: 0.3, twist: -0.95, turn: 0.45, shrug: 0.4, hL: { f: 12, s: -26, u: -2 }, hR: { f: 10, s: 4, u: -14 } } },
      { t: AT + 0.5, p: { crouch: 5, lean: 0.12, twist: -0.4, turn: 0.1, hL: { f: 4, s: -14, u: -14 }, lit: 0 } },
      { t: AT + 1.2, p: { ...HALE_IDLE, lgrab: 0, hL: HOOK_FIST, x: H[0], y: H[1], face: 0 } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [0, 1, 2].map(i => ({ t0: 0.2, t1: land(i), s: { k: 'cone', x: H[0], y: H[1], ang: H0 - SP * (i + 0.5), span: SP + 0.02, r: R } })),
    ev: [
      [0.2, S => {
        const t0 = G.simTime - 0.2, hand = TwR.hand(S, 'hale', 'L');
        // whirled over his head; then flat out round the cone at full length; then drawn back in
        S.rope2.set({ A: hand, slack: 0.04, fresh: true, hook: true, B: () => {
          const t = G.simTime - t0, h = hand(), [cx, cy] = twXY(S, H[0], H[1]);
          if (t < AT - 0.3) { const a = t * 9, r = 30 + Math.min(1, t) * 20; return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * r, u: h.u + 22 }; }
          if (t < AT + 0.1) { const k = clamp((t - AT + 0.3) / 0.4, 0, 1), a = twAn(S, H0 + 0.2 - (TW_RED.lash.span + 0.4) * smooth(k)), r = lerp(80, R - 20, Math.min(1, k * 3)); return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, u: lerp(h.u, 6, Math.min(1, k * 2)) }; }
          const k = clamp((t - AT - 0.1) / 0.6, 0, 1), a = twAn(S, -H0 - 0.2), r = lerp(R - 20, 20, smooth(k));
          return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, u: lerp(6, h.u, k) };
        } });
      }],
      [0.25, () => Sfx.play('twLoop')], [0.75, () => Sfx.play('twLoop')], [AT - 0.3, () => Sfx.play('twSwing')],
      ...[0, 1, 2].map(i => [land(i) - 0.02, S => {
        const [cx, cy] = twXY(S, H[0], H[1]), a = twAn(S, H0 - SP * (i + 0.5));
        Sfx.play('twLash');
        for (const d of [0.45, 0.7, 0.95]) FX.dust(cx + Math.cos(a) * R * d, cy + Math.sin(a) * R * d, 3, a - Math.PI / 2, { speed: 220, size: 8 });
        if (i === 2) Cam.shake(4, 0.2);
      }]),
      [AT + 0.75, S => S.rope2.off()],
    ],
  });
}
// Halves: he sets his boot to the split block and kicks both halves off its step, down two lanes that cross on you
{
  const H = [-60, 0], P = [300, 0], KICK = 1.1;
  twScene('rhalves', {
    name: 'Halves', dur: 2.2, cam: [40, -20], zoom: 0.9,
    hale: { breathe: 0, keys: [
      { t: 0, p: { ...HALE_IDLE, lgrab: 0, hL: HOOK_FIST, x: H[0], y: H[1], face: 0, lit: 0 } },
      { t: 0.2, p: { lit: 1, crouch: 4, lean: -0.1 } },
      // the right knee comes up, the boot drawn back
      { t: 0.75, p: { crouch: 2, lean: -0.22, twist: 0.2, head: 0.1, shrug: 0.5, gnd: [[8, 8, 22], [-4, -10, 0]], hR: { f: -6, s: 16, u: -6 }, hL: { f: 6, s: -16, u: -10 } } },
      { t: KICK - 0.08, p: { crouch: 3, lean: -0.3, twist: 0.25, gnd: [[-2, 8, 26], [-4, -10, 0]] } },
      // and stamped out flat
      { t: KICK, p: { crouch: 6, lean: 0.24, twist: -0.1, head: 0.15, shrug: 0.2, gnd: [[34, 6, 12], [-8, -10, 0]], hR: { f: -14, s: 14, u: -10 }, hL: { f: 8, s: -14, u: -16 } } },
      { t: KICK + 0.45, p: { crouch: 7, lean: 0.2, twist: 0, gnd: [[14, 8, 0], [-8, -10, 0]], lit: 0 } },
      { t: 2.2, p: { ...HALE_IDLE, lgrab: 0, hL: HOOK_FIST, x: H[0], y: H[1], face: 0, gnd: null } },
    ] },
    hunter: [{ t: 0, at: P, look: Math.PI }],
    marks: [],
    ev: [[0.2, S => { const b = G.boss; if (b && b.type === 'twins') b.kickHalves(KICK - 0.2); }], [0.7, () => Sfx.play('twLift')], [KICK, () => { Sfx.play('twCrack'); Cam.shake(6, 0.3); }]],
  });
}
Object.assign(TWM, { rgaff: { hits: ['rhook'] }, rlash: { hits: ['rlash', 'rlash', 'rlash'] }, rhalves: { hits: [] } });
Object.assign(RANGES.twins, { rgaff: 'mid', rlash: 'mid', rhalves: 'any' });

// What they do once the tools have changed hands. Hale sets it up, Hollow finishes it.
const TW_RED_SETS = { slow: 12, sets: [['rgaff', 'uover'], ['udrag'], ['rlash'], ['rhalves'], ['uover', 'rgaff'], ['rlash', 'udrag'], ['rgaff', 'udrag'], ['udrag', 'uover']] };
const TW_RED_SOLO = { hale: ['rgaff', 'rlash'], hollow: ['udrag', 'uover'] };

// One half of the block, kicked: its lane fills, then it goes down it, and comes to rest at the end
class TwHalf extends Stray {
  constructor(b, x, y, ang, len, wait, side) {
    super(b, x, y, { wait, stay: 99, r: TW_RED.halves.r });
    Object.assign(this, { x0: x, y0: y, ang, len, side, hitSet: new Set(), roll: 0 });
  }
  get lane() { return Shape.lane(this.x0, this.y0, this.ang, this.len, TW_RED.halves.w); }
  land() { this.go = 0; Sfx.play('twAxeStone', 0.6); }
  update(dt) {
    const b = this.boss;
    if (!this.done && (b.staged || b.hp <= 0)) { this.dead = true; return; }
    this.t += dt;
    if (!this.done) { if (this.t >= this.wait) { this.done = true; this.land(); } return; }
    const D = TW_RED.halves, k = Math.min(1, (this.go += dt) / D.slide), d = this.len * (1 - Math.pow(1 - k, 1.6));
    this.x = this.x0 + Math.cos(this.ang) * d; this.y = this.y0 + Math.sin(this.ang) * d; this.roll += dt * 9 * (1 - k);
    for (const q of hostilesOf('foe')) if (!q.dead && !this.hitSet.has(q) && dist(q, this) < D.r + (q.r || 0)) { this.hitSet.add(q); b.strike(q, TW_BLOWS.halves, b.hale, { k: 'lane', ang: this.ang }); }
    if (Math.random() < dt * 40) { FX.dust(this.x, this.y, 2, this.ang + Math.PI, { speed: 160, size: 9 }); FX.spark(this.x, this.y, { z: 2, vx: rand(-80, 80), vy: rand(-60, 60), vz: rand(60, 160), life: 0.3, size: 3, color: '#ffd9a0', grav: 300 }); }
    if (k >= 1) { this.dead = true; (b.halvesAt = b.halvesAt || []).push({ x: this.x, y: this.y, side: this.side, ang: this.ang }); Sfx.play('twClack', 0.6); FX.dust(this.x, this.y, 10, null, { speed: 160, size: 10 }); Cam.shake(3, 0.2); }
  }
  drawMark(g) {
    if (!this.done) Shape.draw(g, this.lane, clamp(this.t / this.wait, 0, 1));
    else twDrawHalf(g, this.x, this.y, this.side, this.roll);
  }
  draw() {}
}
// half a chopping block of black oak, on its side
function twDrawHalf(g, x, y, side, roll = 0) {
  const L = PixLayer.begin(g), X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y) * ART_S), W = ['#1a120c', '#2b1e14', '#3f2c1d', '#55402c'].map(PK), D = PK('#0a0705');
  const bob = Math.round(Math.abs(Math.sin(roll)) * 2);
  L.oval(X, Y + 1, 12, 5, PK('#0a0705'));
  for (let i = 0; i < 9; i++) L.row(X - 7, Y - 12 - bob + i, 14, i < 2 ? W[3] : i > 6 ? W[0] : W[1]);
  for (let i = 0; i < 9; i++) L.dot(X + (side > 0 ? -7 : 6), Y - 12 - bob + i, D);
  for (let i = 0; i < 6; i++) L.dot(X - 5 + i * 2, Y - 9 - bob + (i % 2), W[0]);
  L.end();
}

// ======================================================================== the fight, Red
{
  const TP = Twins.prototype, base = {};
  for (const k of ['labForm', 'nextAct', 'nextSet', 'sidePick', 'startMove', 'canPrep', 'greedy', 'caught', 'die', 'lastStand', 'light', 'drawUnder', 'drawOver', 'updateSide', 'walk', 'reachOf']) base[k] = TP[k];
  const get = k => Object.getOwnPropertyDescriptor(TP, k).get;
  const might = get('dmgMult'), name = get('barName');
  Object.defineProperty(TP, 'dmgMult', { get() { return might.call(this) * (this.red ? RED.bossDmg : 1); }, configurable: true });
  Object.defineProperty(TP, 'barName', { get() { const n = name.call(this); return this.red ? n.replace('HALE AND HOLLOW', 'HALE AND HOLLOW, THE RED ROPE') : n; }, configurable: true });

  // the Exchange: Hale gives up the axe and takes the rope and hook; Hollow ties the rope to the haft and drags it
  TP.exchange = function () {
    if (this.exchanged) return;
    this.exchanged = true;
    this.dropAxe();
    this.hollow.rig.noHook = true;
    this.haulRope.set({ A: TwR.hand(this.S, 'hollow', 'R'), B: () => this.haftEnd(), slack: 0.3, hook: false, fresh: true });
    Sfx.play('twAxeStone', 0.6); Sfx.play('twKnot');
    FX.dust(this.haul.x, this.haul.y, 8, null, { speed: 120, size: 8 });
  };
  // ... and back, for the last stand, which goes as it always does
  TP.unExchange = function () {
    if (!this.exchanged) return;
    this.exchanged = false;
    this.hale.rig.noAxe = false; this.hollow.rig.noHook = false;
    this.haul = null; if (this.haulRope) this.haulRope.off();
    if (this.haulThing) { G.room.things = G.room.things.filter(q => q !== this.haulThing); this.haulThing = null; }
  };
  TP.nextAct = function (n) { base.nextAct.call(this, n); if (this.red && n === 2) this.exchange(); };
  TP.labForm = function (a) { const r = base.labForm.call(this, a); if (this.red && a === 2) this.exchange(); return r; };
  TP.die = function () { if (this.act !== 3) this.unExchange(); return base.die.call(this); };
  TP.lastStand = function () {
    base.lastStand.call(this);
    if (this.red) this.maxHp = this.hp = Math.round(this.maxHp * RED.bossHp);
  };

  // what they choose, with the tools changed over
  const swap = (obj, list, fn) => { const was = { ...obj }; Object.assign(obj, list); try { return fn(); } finally { Object.assign(obj, was); } };
  TP.nextSet = function () {
    if (this.exchanged && this.act === 2) {
      // (Halves comes once, by the third set at the latest)
      this.redSets = (this.redSets || 0) + 1;
      if (!this.halvesDone && this.redSets === 3 && TW_BLOCK.split) return ['rhalves'];
      const s = nextSetOf(this, TW_RED_SETS, 3); return this.halvesDone ? s.filter(id => id !== 'rhalves') : s;
    }
    return base.nextSet.call(this);
  };
  TP.sidePick = function (T) { return this.exchanged ? swap(TW_SOLO, TW_RED_SOLO, () => base.sidePick.call(this, T)) : base.sidePick.call(this, T); };
  TP.startMove = function (id) {
    if (id === 'rhalves' && (this.halvesDone || !TW_BLOCK.split)) id = 'rlash';
    return this.exchanged ? swap(TW_ALONE, TW_RED_SOLO, () => swap(TW_SOLO, TW_RED_SOLO, () => base.startMove.call(this, id))) : base.startMove.call(this, id);
  };
  // (a move ending hands the tools back in a normal fight; not after the Exchange. And the Noose is not used: the
  // Shared Sentence takes its place)
  base.cleanLane = TP.cleanLane; base.update = TP.update;
  TP.cleanLane = function (L) { const r = base.cleanLane.call(this, L); if (this.exchanged) { this.hale.rig.noAxe = true; this.hollow.rig.noHook = true; } return r; };
  TP.update = function (dt) { if (!this.exchanged) return base.update.call(this, dt); this.noose = false; return swap(TW_SOLO, TW_RED_SOLO, () => base.update.call(this, dt)); };
  // hauled in by the Long Gaff: Hollow's axe is waiting, not his heel
  base.updateLane = TP.updateLane;
  TP.updateLane = function (L, dt) {
    const r = base.updateLane.call(this, L, dt);
    if (this.exchanged) { if (this.queue[0] === 'oheel') this.queue[0] = 'uover'; if (this.side.next === 'oheel') this.side.next = 'uover'; }
    return r;
  };
  TP.canPrep = function (T) { return !this.exchanged && base.canPrep.call(this, T); };
  TP.greedy = function () { if (this.exchanged) { this.answered = false; return false; } return base.greedy.call(this); };
  // the other brother joins in sooner
  TP.updateSide = function (dt) { if (this.red && this.side.st === 'free') this.side.gap -= dt * TW_RED.gap; return base.updateSide.call(this, dt); };
  // Halves: Hale goes to the block first
  TP.walk = function (T, x, y, dt, near) {
    if (this.state === 'close' && this.then === 'rhalves' && T === this.hale) { const a = angTo({ x: PIT.cx, y: PIT.cy }, this.target()); x = PIT.cx - Math.cos(a) * 62; y = PIT.cy - Math.sin(a) * 62; near = 10; }
    return base.walk.call(this, T, x, y, dt, near);
  };
  TP.reachOf = function (id) { return id === 'rhalves' ? (dist(this.hale, { x: PIT.cx, y: PIT.cy }) < 80 ? 1e4 : -1e4) : base.reachOf.call(this, id); };
  // both halves off the block, down two lanes that cross where the hunter stands
  TP.kickHalves = function (wait) {
    if (this.halvesDone) return;
    this.halvesDone = true; TW_BLOCK.kicked = true;
    const D = TW_RED.halves, P = this.target(), a0 = angTo({ x: PIT.cx, y: PIT.cy }, P);
    [-1, 1].forEach(sd => {
      const a = a0 + sd * D.spread, x = PIT.cx + Math.cos(a) * 30, y = PIT.cy + Math.sin(a) * 30;
      let len = D.len;
      while (len > 200 && Math.hypot(x + Math.cos(a) * len - PIT.cx, y + Math.sin(a) * len - PIT.cy) > PIT.R - 50) len -= 20;
      G.projectiles.push(new TwHalf(this, x, y, a, len, wait, sd));
    });
  };

  // caught by the Long Gaff: hauled to Hollow's feet
  TP.caught = function (L, kind, hit, s) {
    if (kind === 'rhaul') {
      const P = G.player;
      if (hit && P.coatSlip && P.coatSlip()) hit = false;
      if (!hit) return;
      L.S.caught = true; G.run.hooked = (G.run.hooked || 0) + 1;
      if (this.red) G.run.twCaught = true;
      const O = this.hollow, a = angTo(O, P), h = this.parts.hook.broken ? 0.5 : 1, x1 = O.x + Math.cos(a) * 90, y1 = O.y + Math.sin(a) * 90;
      L.sc.pull = { t: 0, dur: 0.6 * (h < 1 ? 0.7 : 1), x0: P.x, y0: P.y, x1: lerp(P.x, x1, h), y1: lerp(P.y, y1, h) };
      return;
    }
    const r = base.caught.call(this, L, kind, hit, s);
    if (this.red && L.S.caught) G.run.twCaught = true;
    return r;
  };

  TP.light = function () { const o = base.light.call(this); if (this.red) o.col = o.col.map((v, i) => Math.round(lerp(v, TW_RED.lamp[i], 0.55))); return o; };
  TP.drawUnder = function (g) { base.drawUnder.call(this, g); for (const h of this.halvesAt || []) twDrawHalf(g, h.x, h.y, h.side); };
  // Hale with the rope: the hook in his left fist (unless it is out)
  TP.drawOver = function (g) { base.drawOver.call(this, g); if (this.exchanged && !this.S.rope2.on && this.act === 2) twDrawFistHook(g, this.hale); };
}
// a scene keeps the tools where the Exchange put them
{
  const start = TwScene.start;
  TwScene.start = function (S, def) {
    const r = start.call(this, S, def), b = G.boss;
    if (S.game && b && b.type === 'twins' && b.exchanged) { S.hale.rig.noAxe = true; S.hollow.rig.noHook = true; }
    return r;
  };
}
// with the halves gone, only the step is left
{
  const draw = TW_BLOCK.draw;
  TW_BLOCK.draw = function (ctx) {
    if (!this.kicked || !G.boss || G.boss.type !== 'twins') return draw.call(this, ctx);
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y) * ART_S), S = ['#2a2724', '#3e3a36', '#56514b', '#6f6962'].map(PK);
    L.oval(X, Y + 1, 30, 19, S[0]); L.oval(X, Y, 30, 18, S[1]); L.oval(X, Y - 2, 29, 17, S[2]); L.oval(X, Y - 3, 27, 15, S[3]);
    for (let i = 0; i < 14; i++) L.dot(X - 6 + i, Y - 3 + (i % 3) - 1, S[0]);
    L.end();
  };
  const place = BOSSES.twins.place;
  BOSSES.twins.place = function (room) {
    TW_BLOCK.kicked = false;
    const b = place.call(this, room);
    if (isRed()) { b.red = true; b.maxHp = b.hp = Math.round(TW_FIGHT.hp * RED.bossHp); }
    return b;
  };
}
