'use strict';
// What Hale and Hollow give him: a shadow of whichever of them was left standing, its bond, trait and signature
// (plan 14, A13). Only the last one standing can be raised, so owning both takes a second win with the other left
// for last. The shadows are the twins' own bodies (twins-body.js), played through their own moves, in black flame.
//
//   Hale (twinHale): a bruiser. Mow; Haft Check from level 10; signature Headsman. Bond: The Block.
//   Hollow (twinHollow): a controller. Lash from range; Heel from level 10; signature Hook and Hold. Bond: Short Rope.

SHADOW_DEFS.twinHale = { name: 'Hale', cost: 5, field: 1, boss: true, big: true, from: 'twins', pair: 'twinHollow' };
SHADOW_DEFS.twinHollow = { name: 'Hollow', cost: 5, field: 1, boss: true, big: true, from: 'twins', pair: 'twinHale' };

// (each number in brackets is for one grade, Common to Marshal)
BONDS.twinHale = {
  name: 'The Block', down: [1.5, 1.75, 2, 2.25, 2.5], boss: [0.5, 0.6, 0.75, 0.85, 1], k: 3,
  by: (B, g) => `${B.down[g]} s longer, bosses ${B.boss[g]} s`,
  say: (B, g) => `enemies you knock down stay down ${B.down[g]} s longer (a staggered boss ${B.boss[g]} s longer), and Hale's blows on anything down deal ${B.k} times his damage`,
};
BONDS.twinHollow = {
  name: 'Short Rope', cd: [9, 8, 7, 6.5, 6], hold: [1.2, 1.45, 1.7, 1.95, 2.2], stagger: [4, 5, 6, 7, 8],
  by: (B, g) => `${B.hold[g]} s, every ${B.cd[g]} s`,
  say: (B, g) => `when your heavy attack lands, Hollow hooks that enemy and holds it for ${B.hold[g]} s. Bosses and heavy enemies take ${B.stagger[g]} Stagger instead. At most every ${B.cd[g]} s`,
};
TRAITS.twinHale = { name: 'Sharp', k: 1.5, rest: 5, say: T => `after ${T.rest} s without attacking, his next hit deals ${Math.round((T.k - 1) * 100)}% more` };
TRAITS.twinHollow = { name: 'Long Reach', k: 0.6, t: 2, say: T => `enemies he hits move ${Math.round((1 - T.k) * 100)}% slower for ${T.t} s` };
SIGS.twinHale = { name: 'Headsman', move: 'headsman', say: () => `raises the axe and drops it down a long lane: ${SIG_MULT} times his damage, and ${SIG_STAGGER} Stagger to the first enemy. Double on an enemy Hollow is holding` };
SIGS.twinHollow = { name: 'Hook and Hold', move: 'hold', say: () => `throws his hook down a long lane at the enemy you point at: ${SIG_MULT} times his damage, and it is held for ${TW_SHADE.sigHold} s. Bosses take ${SIG_STAGGER} Stagger` };

const TW_SHADE = { sigHold: 2.5, twin: 2 };

// ---------------------------------------------------------------- the body

// (a shadow leaves no rust behind it)
function twQuiet(f) { const sv = typeof TwAura !== 'undefined' ? TwAura.step : null; if (sv) TwAura.step = () => {}; try { f(); } finally { if (sv) TwAura.step = sv; } }

// The rig the monster code drives: one of the twins' own bodies. The monster says where it stands and which way it
// faces; the body walks, rests, or plays one of its moves at the time the monster's wind-up and strike say.
class TwShadeRig {
  constructor(who, x, y, ang) {
    Object.assign(this, { who, x, y, z: 0, vx: 0, vy: 0, face: ang, t: null, time: 0, wantGhost: false, paw: null, J: null, onStep: null });
    this.quiet(() => { this.b = new TwBody(who, x, y); });
    this.b.alpha = 1; this.J = this.b.rig.J;
  }
  // (a shadow leaves no rust behind it, and its moves don't set off the yard's own sounds and dust)
  quiet(f) { twQuiet(f); }
  get ang() { return this.face; }
  set ang(v) { this.face = v; }
  get spr() { return this.b.rig.spr; }
  set spr(v) { this.b.rig.spr = v; }
  pose(p) { return p; }
  reset(x, y, a) { this.x = x; this.y = y; this.face = a; const b = this.b; b.x = x; b.y = y; b.ang = b.dir = a; if (b.base) b.base = { x, y }; }
  squash() {}
  flinch(a) { if (this.b.rig.flinch) this.b.rig.flinch(a === undefined ? this.face + Math.PI : a, 30); }
  // the act it should be in, and where in it
  update(dt) {
    const b = this.b;
    this.time += dt;
    this.quiet(() => {
      if (b.act && !b.act.scene) {
        if (b.id === 'rest') { b.base = { x: this.x, y: this.y }; b.dir += clamp(angDiff(b.dir, this.face), -6 * dt, 6 * dt); }
        else { b.x = this.x; b.y = this.y; b.dir += clamp(angDiff(b.dir, this.face), -8 * dt, 8 * dt); }
      }
      b.ei = 1e9;
      if (this.at !== undefined && b.act.scene) b.t = Math.max(0, this.at - dt);
      b.update(dt);
    });
    this.J = b.rig.J;
  }
  lerpJ() { return this.J; }
}

// The part of each move the shadow plays: its act, and the act's times at the start of the wind-up, the blow, the end
// of the blow and the end of the recovery.
const TW_SHADE_ACTS = {
  mow: ['hmow', 0.2, 0.9, 1.3, 1.9],
  haft: ['hhaft', 0.1, 0.5, 0.8, 1.3],
  headsman: ['hdrop', 0.15, 1.25, 1.6, 2.4],
  lash: ['olash', 0.08, 0.55, 0.8, 1.2],
  heel: ['oheel', 0.15, 0.6, 0.9, 1.3],
  hold: ['ohook', 0.15, 1.0, 1.3, 2.0],
};

class TwShade extends Monster {
  update(dt) {
    super.update(dt);
    const R = this.rig, b = R.b, st = this.state, A = this.mv && TW_SHADE_ACTS[this.mv];
    R.x = this.x; R.y = this.y;
    if (A && ['windup', 'strike', 'recover'].includes(st) && !this.dead) {
      const [id, a0, a1, a2, a3] = A, act = TW_ACTS[R.who][id];
      if (b.id !== id || this.actFor !== this.moveN) {
        // a move starts where the shadow stands, turned toward its mark (the act's first key is put there)
        this.actFor = this.moveN;
        const K = twFulls(act)[0];
        R.quiet(() => b.enter(id, this.lungeAng, { ox: this.x, oy: this.y, hx: K.x, hy: K.y, rot: this.lungeAng - K.face }));
      }
      const W = this.windDur(), D = this.strikeDur || this.move.dur, rec = this.move.rec;
      R.at = st === 'windup' ? lerp(a0, a1, clamp(this.t / W, 0, 1)) : st === 'strike' ? lerp(a1, a2, clamp(this.t / D, 0, 1)) : lerp(a2, a3, clamp(this.t / rec, 0, 1));
    } else {
      R.at = undefined;
      const moving = Math.hypot(this.x - (this.lastX ?? this.x), this.y - (this.lastY ?? this.y)) / Math.max(dt, 1e-4);
      const want = !this.dead && moving > 30 && st === 'chase' ? 'walk' : 'rest';
      if (b.id !== want) R.quiet(() => { b.dir = b.ang; b.enter(want, b.ang); });
      if (want === 'walk') b.goSpeed = Math.min(moving, 400);
    }
    // during a move the body goes where the move takes it, and the shadow with it
    if (b.act && b.act.scene && R.at !== undefined) { this.x = b.x; this.y = b.y; keepInRoom(this); }
    this.lastX = this.x; this.lastY = this.y;
    b.litOn = this.state === 'windup' || this.buffed ? 1 : 0;
  }
  begin(name, tg) { this.moveN = (this.moveN || 0) + 1; super.begin(name, tg); }
  draw(ctx, alpha = 1) {
    const b = this.rig.b;
    if (!b.rig.J || this.hidden) return;
    let a = this.state === 'spawn' ? clamp(this.t / 0.5, 0, 1) : 1;
    if (this.dead && this.fade !== undefined) a = this.fade;
    a *= tempAlpha(this) * alpha;
    b.lit = this.lit;
    b.alpha = a;
    b.draw(ctx, { shadow: this.team === 'ally', noAura: true, eyeBright: this.state === 'windup' ? 2 : 1.4,
      tint: this.flash > 0 ? { color: '#ffffff', a: Math.min(0.5, this.flash * 7) } : this.shade ? { color: '#05030c', a: this.shade * 0.92 } : null });
    // the cut rope it kept: from Hale's belt, or in Hollow's hand
    if (this.team === 'ally' && this.sh) twCutRope(ctx, this);
    if (this.rope && this.rope.until && G.simTime > this.rope.until) this.rope = null;
    if (this.rope) twShadeLine(ctx, this.rope.from(), this.rope.to(), this.rope.k);
  }
}

// A rope of black flame between two points, drawn the way a rope lies (a short sag); k: how much of it is out
function twShadeLine(ctx, a, b, k = 1) {
  if (!a || !b) return;
  const L = PixLayer.begin(ctx), dark = packRGB(22, 8, 70, 230), mid = packRGB(138, 108, 255), tip = packRGB(240, 230, 255), t = Math.floor(G.time * 12);
  const x0 = scrX(a.x, a.y) * ART_S, y0 = scrY(a.x, a.y, a.u) * ART_S, x1 = lerp(x0, scrX(b.x, b.y) * ART_S, k), y1 = lerp(y0, scrY(b.x, b.y, b.u) * ART_S, k), n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let j = 0; j <= n; j++) { const u = j / n, x = Math.round(lerp(x0, x1, u)), y = Math.round(lerp(y0, y1, u) + Math.sin(Math.PI * u) * Math.min(10, n * 0.04)); L.dot(x, y + 1, dark); L.dot(x, y, modp(j - t * 2, 14) < 2 ? tip : mid); }
  L.end();
}
// The length of cut rope each raised twin keeps
function twCutRope(ctx, m) {
  const J = m.rig.J;
  if (!J) return;
  const at = m.rig.who === 'hale' ? J.O : J.aL && J.aL[2];
  if (!at) return;
  const sw = Math.sin(G.time * 2.2 + m.x * 0.01) * 6, end = { x: at.x + Math.cos(m.rig.face + Math.PI) * 10 + sw, y: at.y + 6, u: Math.max(2, at.u - 34) };
  twShadeLine(ctx, at, end, 1);
}
// a hand of the shadow, in the world
const twShadeHand = (m, side = 'R') => { const J = m.rig.J, p = J && J['a' + side] && J['a' + side][2]; return p ? { x: p.x, y: p.y, u: p.u } : { x: m.x, y: m.y, u: 50 }; };
const twChest = e => { const J = e.rig && e.rig.J, c = J && (J.chest || J.O); return c ? { x: c.x, y: c.y, u: c.u } : { x: e.x, y: e.y, u: (e.z || 0) + (e.r || 20) }; };
// anything on the floor and helpless: knocked down, held, or a boss that's staggered
const twDown = e => !!e && (e.state === 'down' || e.state === 'getup' || e.down === true || e.st === 'down' || G.projectiles.some(q => q instanceof Snare && q.e === e && !q.dead));

// Held on a short rope: it can't move until the rope gives (a Snare that draws as a line from the shadow's hand)
class TwHold extends Snare {
  constructor(e, t, w) { super(e, t); this.w = w; e.hookT = G.simTime + t; }
  draw(ctx) { const w = this.w; if (w && !w.dead) twShadeLine(ctx, twShadeHand(w), twChest(this.e), Math.min(1, (this.max - this.t) / 0.12)); }
}
// Slowed: whatever it moves this step, it only gets part of the way
class TwSlow {
  constructor(e, t) { Object.assign(this, { e, t, x: e.x, y: e.y, z: 0, lx: e.x, ly: e.y, dead: false }); for (const q of G.projectiles) if (q instanceof TwSlow && q.e === e) q.dead = true; }
  update(dt) {
    const e = this.e, k = TRAITS.twinHollow.k;
    this.t -= dt;
    if (this.t <= 0 || e.dead) { this.dead = true; return; }
    if (e.state !== 'air') { e.x = this.lx + (e.x - this.lx) * k; e.y = this.ly + (e.y - this.ly) * k; }
    this.lx = this.x = e.x; this.ly = this.y = e.y;
    if (Math.random() < dt * 6) FX.bit(e.x + rand(-10, 10), e.y + rand(-6, 6), { z: rand(4, 20), vz: 10, grav: 0, life: 0.5, cols: SHADE_BITS });
  }
  draw() {}
}
function twHook(w, e, t, stagger) {
  if (!e || e.dead || e.state === 'corpse') return;
  Sfx.play('twRope', 0.8);
  FX.bitBurst(e.x, e.y, 30, 10, { speed: 200, up: 150, cols: SHADE_BITS });
  if (e.isBoss || (e.def && (e.def.heavy || e.def.rooted))) { if (e.takeHit) e.takeHit(1, G.player, { ang: angTo(w, e), tier: 1, stagger, echo: true }); e.hookT = G.simTime + 1.2; return; }
  G.projectiles.push(new TwHold(e, t, w));
}

// ---------------------------------------------------------------- the kits

const twShadeKit = (who, o) => ({
  name: who === 'hale' ? 'Hale' : 'Hollow', cls: TwShade,
  get gate() { return GATES.gallows ? GATES.gallows.name : ''; },
  body: 'brute', boss: true, spawnT: 1.0, flairT: 1.4,
  gore: SHADE_BITS, hue: ['#8a6cff', '#f0e6ff', '#140a34'],
  rig: (x, y, ang) => new TwShadeRig(who, x, y, ang),
  step() {},
  tick(m, dt) { if (Math.random() < dt * 1.2) FX.bit(m.x + rand(-26, 26), m.y + rand(-14, 14), { z: rand(10, 70), vz: 30, life: rand(0.6, 1.1), grav: 0, cols: SHADE_BITS }); },
  pose: () => ({}),
  dead: () => ({}),
  ...o,
});
// a blow of his: the axe's arc, in shadow
const twShadeArc = (m, o) => FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, r: 220, w: 36, z: 40, sweep: 0.14, life: 0.26, cols: VS.cols, big: true, ...o });
// Hale's hits: triple on anything down while he leads (The Block), double on what Hollow is holding (Headsman)
const twHaleK = (m, t, sig) => (bondNow('twinHale') === m && twDown(t) ? BONDS.twinHale.k : 1) * (sig && t.hookT > G.simTime ? TW_SHADE.twin : 1);
function twHaleStrike(m, shape, mult, o, sig) {
  // (each target gets its own multiplier: traitK asks m.perK for it)
  m.perK = t => twHaleK(m, t, sig);
  try { return m.strike(shape, mult, o); } finally { m.perK = null; }
}

KITS.twinHale = twShadeKit('hale', {
  def: { hp: 980, r: 30, s: 2.4, speed: 210, dmg: 30, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 120, far: 210, circle: 0.5, back: 0.4, face: true }, turn: 3.5, turnAim: 7, acc: 4,
  voice: { tell: 'twLift', attack: 'twSwing', yelp: 'twHitHale', die: 'twFall' },
  moves: {
    // Mow: the axe low and wide, a flat cone in front
    mow: {
      range: [0, 200], wind: 0.7, lock: 0.7, dur: 0.3, rec: 1.0, weight: 3, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.6, 230),
      go(m) { m.did = false; Sfx.play('twSwing', 0); },
      run(m) { if (m.did || m.t < 0.06) return; m.did = true; twShadeArc(m, { a0: 1.3, a1: -1.3 }); twHaleStrike(m, Shape.cone(m.x, m.y, m.lungeAng, 2.6, 230), 1.5, { kb: 260, stagger: 5, tier: 3 }); },
      end(m) { m.swungAt = G.simTime; },
    },
    // Haft Check (level 10): the butt of the haft driven straight out, short and hard
    haft: {
      range: [0, 110], wind: 0.45, lock: 0.75, dur: 0.25, rec: 0.8, weight: 2, firm: true, lv: 10,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 150, 70),
      go(m) { m.did = false; Sfx.play('twClack', 0.6); },
      run(m) { if (m.did || m.t < 0.05) return; m.did = true; FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 40, thrust: true, w: 18, len: 150, sweep: 0.05, life: 0.18, cols: VS.cols }); twHaleStrike(m, Shape.lane(m.x, m.y, m.lungeAng, 150, 70), 1.2, { kb: 380, stagger: 8, tier: 3 }); },
      end(m) { m.swungAt = G.simTime; },
    },
    // Headsman, his signature: the axe straight up, then dropped down a long lane
    headsman: {
      range: [0, 420], wind: 1.0, lock: 0.8, dur: 0.35, rec: 1.0, weight: 0, firm: true, sig: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 520, 60),
      go(m) { m.did = false; Sfx.play('twSwing', 1); },
      run(m) {
        if (m.did || m.t < 0.1) return;
        m.did = true;
        const S = Shape.lane(m.x, m.y, m.lungeAng, 520, 60);
        Cam.shake(9, 0.35); FX.crack(m.x + Math.cos(m.lungeAng) * 90, m.y + Math.sin(m.lungeAng) * 90, 120);
        for (let d = 60; d < 520; d += 46) { const x = m.x + Math.cos(m.lungeAng) * d, y = m.y + Math.sin(m.lungeAng) * d; FX.flame(x + rand(-14, 14), y + rand(-8, 8), { h: rand(30, 60), w: rand(8, 12), life: rand(0.4, 0.7) }); }
        FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, z: 30, thrust: true, w: 30, len: 520, sweep: 0.04, life: 0.3, cols: VS.cols, big: true });
        twHaleStrike(m, S, 1.8, { kb: 200, stagger: 12, tier: 4 }, true);
      },
      end(m) { m.swungAt = G.simTime; },
    },
  },
});

KITS.twinHollow = twShadeKit('hollow', {
  def: { hp: 760, r: 22, s: 1.8, speed: 260, dmg: 24, xp: 0, soul: 0, armor: true },
  roam: { near: 230, far: 360, circle: 0.8, back: 0.7, face: true }, turn: 4.5, turnAim: 9, acc: 6,
  voice: { tell: 'twLoop', attack: 'twLash', yelp: 'twHitHollow', die: 'twFall' },
  moves: {
    // Lash: the rope cracked out along a thin lane
    lash: {
      range: [60, 400], wind: 0.6, lock: 0.75, dur: 0.25, rec: 0.9, weight: 3, firm: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 420, 36),
      go(m) { m.did = false; Sfx.play('twLash'); m.rope = { from: () => twShadeHand(m), to: () => ({ x: m.x + Math.cos(m.lungeAng) * 420, y: m.y + Math.sin(m.lungeAng) * 420, u: 14 }), k: 0 }; },
      run(m, k) {
        if (m.rope) m.rope.k = clamp(k * 2.2, 0, 1);
        if (m.did || m.t < 0.08) return;
        m.did = true;
        const e = m.ahead(420);
        FX.ring(e.x, e.y, 8, 60, '#c8b4ff', 0.3, 5);
        m.strike(Shape.lane(m.x, m.y, m.lungeAng, 420, 36), 1.4, { kb: 120, stagger: 4, tier: 2, on: t => twLongReach(m, t) });
      },
      end(m) { m.rope = null; },
    },
    // Heel (level 10): the knee up, the heel driven out, and whatever is there shoved away
    heel: {
      range: [0, 130], wind: 0.4, lock: 0.75, dur: 0.22, rec: 0.7, weight: 4, firm: true, lv: 10,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.4, 120),
      go(m) { m.did = false; Sfx.play('twCoat', 0.6); },
      run(m) { if (m.did || m.t < 0.05) return; m.did = true; FX.dust(m.x + Math.cos(m.lungeAng) * 40, m.y + Math.sin(m.lungeAng) * 40, 8, m.lungeAng, { speed: 200 }); m.strike(Shape.cone(m.x, m.y, m.lungeAng, 1.4, 120), 1.1, { kb: 520, stagger: 6, tier: 3, on: t => twLongReach(m, t) }); },
    },
    // Hook and Hold, his signature: the hook thrown down a long lane; what it catches is held
    hold: {
      range: [0, 560], wind: 0.8, lock: 0.85, dur: 0.3, rec: 0.9, weight: 0, firm: true, sig: true,
      shape: m => Shape.lane(m.x, m.y, m.lungeAng, 600, 50),
      go(m) { m.did = false; Sfx.play('twThrow'); m.rope = { from: () => twShadeHand(m), to: () => ({ x: m.x + Math.cos(m.lungeAng) * 600, y: m.y + Math.sin(m.lungeAng) * 600, u: 14 }), k: 0 }; },
      run(m, k) {
        if (m.rope) m.rope.k = clamp(k * 1.8, 0, 1);
        if (m.did || k < 0.5) return;
        m.did = true;
        m.strike(Shape.lane(m.x, m.y, m.lungeAng, 600, 50), 1.4, { kb: 0, stagger: 4, tier: 3, on: t => twHook(m, t, TW_SHADE.sigHold, SIG_STAGGER) });
      },
      end(m) { m.rope = null; },
    },
  },
});

// Long Reach: what Hollow hits is slowed, from level 5
function twLongReach(m, t) { if (m.team === 'ally' && m.sh && m.sh.level >= 5 && !t.isBoss && !t.dead) G.projectiles.push(new TwSlow(t, TRAITS.twinHollow.t)); }

// A move with a level on it only comes once the shadow has that level; a signature only when it is called for
{
  const sw = Monster.prototype.startWindup;
  Monster.prototype.startWindup = function (tg) {
    const mv = this.kit.moves;
    if (!Object.values(mv).some(M => M.lv || M.sig)) return sw.call(this, tg);
    const keep = {};
    for (const n in mv) if (mv[n].sig || (mv[n].lv && !(this.sh && this.sh.level >= mv[n].lv))) { keep[n] = mv[n]; }
    const all = this.kit.moves, some = {};
    for (const n in all) if (!keep[n]) some[n] = all[n];
    const K = this.kit, was = K.moves;
    K.moves = some;
    try { sw.call(this, tg); } finally { K.moves = was; }
  };
}

// Sharp: after a while without attacking, Hale's next hit deals half again
{
  const tk = Wolf.prototype.traitK;
  Wolf.prototype.traitK = function (t) {
    const x = this.perK ? this.perK(t) : 1;
    if (this.type === 'twinHale' && this.sh && this.sh.level >= 5) return x * (G.simTime - (this.swungAt ?? -99) >= TRAITS.twinHale.rest ? TRAITS.twinHale.k : 1);
    return x * tk.call(this, t);
  };
}

// Short Rope: when his heavy attack lands, Hollow hooks it
{
  const bf = Player.prototype.bondFinisher;
  Player.prototype.bondFinisher = function (e, shape, dmg, a) {
    bf.call(this, e, shape, dmg, a);
    const w = bondNow('twinHollow');
    if (!w || !e || a.echo || e.dead || G.simTime < this.bondAt) return;
    const B = BONDS.twinHollow;
    this.bondAt = G.simTime + B.cd[w.grade];
    twHook(w, e, B.hold[w.grade], B.stagger[w.grade]);
    if (!w.rope) w.rope = { from: () => twShadeHand(w), to: () => twChest(e), k: 1, until: G.simTime + 0.35 };
  };
}
// The Block: what he knocks down stays down longer (data/talents.js: holdFast asks here)
function blockHold(boss) {
  const w = bondNow('twinHale');
  return w ? (boss ? BONDS.twinHale.boss : BONDS.twinHale.down)[w.grade] : 0;
}

// ---------------------------------------------------------------- their Arise (arise.js; the staging is sealed)

twHere('hollow', 'xbow', { dur: 1.0, keys: [{ t: 0, p: { ...HOLLOW_IDLE } }, { t: 0.55, p: { ...HOLLOW_IDLE, lean: 0.55, head: 0.42, crouch: 4, hR: { f: 6, s: 10, u: -30 } } }, { t: 1.0, p: { ...HOLLOW_IDLE, lean: 0.52, head: 0.4, crouch: 4, hR: { f: 6, s: 10, u: -30 } } }] });
const TW_RISE = { pace: 16, look: 0.7, turn: 0.5, low: 1.3, step: 90 };
const twBelt = T => () => { const J = T.rig.J; return J && J.O ? { x: J.O.x - (J.bF ? J.bF.x * 9 * AU : 0), y: J.O.y - (J.bF ? J.bF.y * 9 * AU : 0), u: J.O.u + AU } : { x: T.x, y: T.y, u: 40 }; };
{
  const TP = Twins.prototype, quiet = twQuiet;
  Object.defineProperty(TP, 'ariseType', { get() { return this.alone === 'hollow' ? 'twinHollow' : this.alone === 'hale' ? 'twinHale' : null; }, configurable: true });
  Object.defineProperty(TP, 'ariseOwn', { get() { return true; }, configurable: true });
  Object.defineProperty(TP, 'ariseKeeps', { get() { return true; }, configurable: true });
  Object.defineProperty(TP, 'ariseTimes', { get() { return G.cine && G.cine.willing ? { howl: 3.9, end: 5.6, ash: 1.0 } : { howl: SURGE.top + TW_RISE.look + TW_RISE.turn + 0.3, end: SURGE.top + TW_RISE.look + TW_RISE.turn + TW_RISE.low + 0.9, ash: 1.0 }; }, configurable: true });
  const who = b => b[b.alone || 'hale'], dead = b => b[b.alone === 'hollow' ? 'hale' : 'hollow'];
  // he already has the other one: it comes willingly
  TP.ariseWilling = function () { const D = SHADOW_DEFS[this.ariseType]; return !!(D && G.save.shadows.some(x => x.type === D.pair)); };
  TP.ariseY = function () { return who(this).y; };
  TP.ariseAshAt = function () { const A = who(this), D = dead(this); return { x: (A.x + D.x) / 2, y: (A.y + D.y) / 2 }; };
  TP.ariseGrip = function (c) { const T = this.shade && c.k > 2.3 ? this.shade : who(this), J = T.rig.J; return J && J.chest ? { ...J.chest } : null; };
  // it remembers him: the rope is already wound twice round the dead brother's fist
  TP.ariseOpen = function (c) { c.twWound = true; Sfx.play('twRope', 0.6); };
  TP.ariseSurge = function (c, i, what) {
    const R = this.riseRope;
    if (what === 'tell') { if (R) R.slack = 0.0; Sfx.play('twTwang'); }
    // each surge is the rope hauling back: the shadow slides a pace toward the body
    if (what === 'land') { this.haul = (this.haul || 0) + TW_RISE.pace; Sfx.play('twRope'); if (R) TwFX.fibres(...twRopeMid(R), 4); }
    // each hold parts a strand of the rope
    if (what === 'held') { this.strands = Math.max(0, (this.strands ?? 3) - 1); if (R) { const [x, y, u] = twRopeMid(R); TwFX.fibres(x, y, u, 16); FX.bitBurst(x, y, u, 10, { speed: 160, up: 140, cols: ['#ffffff', '#e9e2d4', '#8a6cff'] }); } Sfx.play('twTwang', 1.3); }
    if (what === 'slip') { this.haul = (this.haul || 0) + TW_RISE.pace; if (R) R.slack = 0.0; }
  };
  // it breaks free: the rope holds, the shadow is pulled back down into the body, and both of them burn together
  TP.ariseBreak = function (c) {
    const A = who(this), D = dead(this), R = this.riseRope, p = G.player, mid = this.ariseAshAt();
    Sfx.play('ariseBreak'); Sfx.play('twTwang', 0.6); Cam.shake(14, 0.5); Cam.punch(-0.05);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    this.backIn = 0;
    // the rope is left lying in a ring
    if (R) { const r = 46; R.set({ A: () => ({ x: mid.x + r, y: mid.y, u: 1 }), B: () => ({ x: mid.x + r, y: mid.y + 1, u: 1 }), script: k => ({ x: mid.x + Math.cos(k * TAU * 0.96) * r, y: mid.y + Math.sin(k * TAU * 0.96) * r * 0.55, u: 1 }), fresh: true }); R.litGo = 0; }
    const a = angTo(A, p); p.kx = Math.cos(a) * 260; p.ky = Math.sin(a) * 260; p.gest = null; p.hurtFwd = false;
    return true;
  };
  // it rises: the last strand parts
  TP.ariseWon = function (c) {
    const R = this.riseRope, S = this.shade;
    Sfx.play('arise'); Sfx.play('twTwang', 1.5); Cam.shake(16, 0.5); Cam.punch(0.05);
    if (R && !c.willing) { const [x, y, u] = twRopeMid(R); TwFX.fibres(x, y, u, 24); FX.bitBurst(x, y, u, 30, { speed: 300, up: 260, life: 0.8, cols: ['#ffffff', '#e9e2d4', '#8a6cff'] }); }
    // the cut end hangs from Hale's belt, or from Hollow's hand
    if (R && S) { const at = this.alone === 'hale' ? twBelt(S) : twHand(S, 'L'); R.set({ A: at, B: () => { const q = at(); return { x: q.x + Math.cos(S.ang + Math.PI) * 14, y: q.y + 4, u: Math.max(2, q.u - 46) }; }, slack: 0.1, hook: false, fresh: true }); R.litGo = 0.4; }
    if (S) FX.ring(S.x, S.y, 20, 380, '#b49cff', 0.7, 12);
    return true;
  };

  TP.ariseStep = function (k, dt, c) {
    const A = who(this), D = dead(this), p = G.player;
    if (!A.rig.J) return;
    if (!this.shade) {
      quiet(() => { this.shade = new TwBody(A.who, A.x, A.y); this.shade.enter('rest', angTo(A, p)); });
      this.strands = 3; this.haul = 0;
      this.riseRope = new TwRope();
      // (owned already: the rope is tied between the two shadows instead)
      if (c && c.willing && this.ariseWilling()) quiet(() => { const B = this.shade2 = new TwBody(D.who, p.x, p.y); B.enter('walk', angTo(p, A)); });
    }
    const S = this.shade, B = this.shade2, R = this.riseRope, f = c ? c.t - SURGE.turn : -9;
    // black flame climbs the survivor first
    if (k > 0.3 && k < 2.6 && !ariseBurnt(c)) {
      const h = clamp((k - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 36;
      for (; this.lick > 1; this.lick--) { const q = rand(TAU), r = rand(8, 34 + h * 16); FX.flame(A.x + Math.cos(q) * r, A.y + Math.sin(q) * r * 0.7, { h: lerp(20, 110, h) * rand(0.7, 1.2), w: rand(8, 13), life: rand(0.5, 0.9), rise: 30 + h * 50 }); }
    }
    // where the shadow stands: out of the body toward him, and hauled back a pace at a time toward the brother
    const toP = angTo(A, p), toD = angTo(A, D), out = c && !c.willing && c.kind !== 'won' ? c.lv : clamp((k - SURGE.from) / (SURGE.top - SURGE.from), 0, 1);
    let at = { x: A.x + Math.cos(toP) * TW_RISE.step * out, y: A.y + Math.sin(toP) * TW_RISE.step * out };
    this.haulK = chase(this.haulK || 0, this.haul || 0, 8, dt);
    at.x += Math.cos(toD) * this.haulK; at.y += Math.sin(toD) * this.haulK;
    if (c && c.kind === 'lost' && f > 0) { this.backIn = Math.min(1, (this.backIn || 0) + dt * 1.6); at = { x: lerp(at.x, A.x, smooth(this.backIn)), y: lerp(at.y, A.y, smooth(this.backIn)) }; }
    S.x = at.x; S.y = at.y; S.base = { x: at.x, y: at.y };
    // which way it looks, and what it does
    const r = k - SURGE.top;
    let face = toP, act = 'rest';
    if (c && c.kind === 'won' && !c.willing) {
      if (r < TW_RISE.look) face = angTo(S, D);                                    // it looks back once
      else if (r < TW_RISE.look + TW_RISE.turn) face = angTo(S, p);
      else act = A.who === 'hale' ? 'xkneel' : 'xbow';                             // then down on one knee, or a bow
    } else if (c && c.willing && r > 0.6) act = A.who === 'hale' ? 'xkneel' : 'xbow';
    else if (c && !c.willing && c.kind === 'fight' && c.t > SURGE.fire) { face = toP; act = 'xreel'; }
    if (act === 'xreel' && A.who === 'hollow') act = 'rest';
    quiet(() => {
      if (S.id !== act) { S.dir = S.ang; S.enter(act, S.ang); }
      S.dir += clamp(angDiff(S.dir, face), -5 * dt, 5 * dt);
      S.ei = 1e9; S.update(dt);
    });
    // the brother's shadow, if he has it: steps out uncalled, kneels, and unties the knot himself
    if (B) {
      const side = { x: S.x + Math.cos(toP + Math.PI / 2) * 70, y: S.y + Math.sin(toP + Math.PI / 2) * 70 }, d = dist(B, side);
      quiet(() => {
        if (k < 2.4 && d > 12) { if (B.id !== 'walk') { B.dir = B.ang; B.enter('walk', B.ang); } B.goSpeed = Math.min(160, d * 2.5); B.dir += clamp(angDiff(B.dir, angTo(B, side)), -6 * dt, 6 * dt); }
        else if (k < 3.2) { if (!['xthread', 'xkneel'].includes(B.id)) { B.dir = angTo(B, S); B.enter(B.who === 'hollow' ? 'xthread' : 'xkneel', B.dir); B.base = { x: B.x, y: B.y }; } }
        else if (B.id !== 'rest') { B.dir = angTo(B, p); B.enter('rest', B.dir); B.base = { x: B.x, y: B.y }; }
        B.ei = 1e9; B.update(dt);
      });
      if (k > 3.0 && !this.didKnot) { this.didKnot = true; Sfx.play('twKnot'); R.set({ A: twBelt(S), B: twBelt(B), slack: 0.35, hook: false, fresh: true }); R.litGo = 0.5; }
    } else if (!R.on && k > 0.2) {
      // the rope from the survivor's shadow to his brother's body (once the shadow is out of him; before that, from him)
      R.set({ A: () => (this.shade.rig.J ? (A.who === 'hale' ? twBelt(this.shade)() : twHand(this.shade, 'R')()) : twBelt(A)()), B: () => twChest(D), slack: 0.3, hook: false, fresh: true });
    }
    if (R.on && !B && c && !c.willing && c.kind === 'fight') {
      R.litGo = c.t > SURGE.fire ? 1 : 0;
      R.slack = chase(R.slack, c.t > SURGE.fire ? 0.02 : 0.3, 2, dt);
    }
    if (R.on && c && c.willing && !B) R.litGo = 0.3;
    R.step(dt);
    // the two bodies left behind fade once it is out of them (both burn together if it broke free)
    const gone = c && c.kind === 'lost' ? smooth(clamp((f - 0.9) / 1.2, 0, 1)) : smooth(clamp((k - (c && c.willing ? 4.2 : SURGE.top + 1.4)) / 1.2, 0, 1));
    A.alpha = D.alpha = 1 - gone;
  };

  TP.drawArise = function (ctx, k, c) {
    const S = this.shade, B = this.shade2, R = this.riseRope, A = who(this), D = dead(this), f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9;
    // (Twins.draw has drawn Hale; Hollow is drawn here)
    if (this.hollow.alpha > 0.02) this.drawBody(ctx, this.hollow, this.lit);
    if (R) R.draw(ctx, true);
    // the rope wound twice round the dead brother's fist, if it refused him before
    if (c && c.twWound) { const q = twHand(D, 'R')(), C = twChest(D); twWound(ctx, q.u > 2 ? q : C); }
    let a = clamp((k - 2.2) / 0.5, 0, 1);
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.6 : 0);
    const out = f > 0 ? 1 - smooth(clamp((f - 0.2) / 0.7, 0, 1)) : 1;
    if (S && S.rig.J && a * out > 0.01) { S.alpha = Math.ceil(a * out * 8) / 8; S.draw(ctx, { shadow: true, noAura: true, eyeBright: 1.5 + a }); }
    if (B && B.rig.J) B.draw(ctx, { shadow: true, noAura: true, eyeBright: 1.6 });
    if (R) R.draw(ctx, false);
  };
}
// the middle of a rope, as [x, y, u]
const twRopeMid = R => { const q = R.P && R.P[Math.floor(R.N / 2)]; return q ? [q.x, q.y, q.u] : [0, 0, 0]; };
// two turns of rope round a fist
function twWound(ctx, q) {
  const L = PixLayer.begin(ctx), X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y, q.u) * ART_S), D = TW_ROPE.dark.map(PK), W = TW_ROPE.lit.map(PK);
  for (const dy of [-2, 2]) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = X + Math.round(Math.cos(a) * 5), y = Y + dy + Math.round(Math.sin(a) * 2); L.dot(x, y + 1, D[2]); L.dot(x, y, Math.sin(a) > 0 ? W[0] : D[1]); }
  L.end();
}
// (a body fading out takes its aura with it)
{
  const db = Twins.prototype.drawBody;
  Twins.prototype.drawBody = function (ctx, T, lit) { if (T.alpha < 0.98 && T.alpha >= 0) { T.lit = lit; T.draw(ctx, { noAura: true }); return; } return db.call(this, ctx, T, lit); };
}
// Sentence asks whether the body a part is on is staggered (data/talents.js: sentenceK)
Twins.prototype.partDown = function (name) { return this.down || (name === 'hook' ? this.hollow : this.hale).st === 'down'; };
