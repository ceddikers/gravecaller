'use strict';
// What Vorn gives him (docs/plan/15): his shadow (kind 'vorn': KITS.demon is his own body's art), its trait, signature
// and bond, and his Arise. The shadow is his own body (demon-body.js) in his four-sword form, wings and all, played
// through his own movements in black flame, without anything those movements do to the world in his fight.
//
//   An Idle Cut; Behind You from level 10 (down into the floor, up behind its mark); signature Four Cuts.
//   Trait Blood on the Blade. Bond Behind You: a perfect dodge sends him up behind whoever attacked.

SHADOW_DEFS.vorn = { name: 'Vorn', cost: 5, field: 1, boss: true, big: true, from: 'demon' };

// (each number in brackets is for one grade, Common to Marshal)
BONDS.vorn = {
  name: 'Behind You', cd: [7, 6.5, 6, 5.5, 5], mult: [1.2, 1.5, 1.8, 2.2, 2.6], stagger: 8,
  by: (B, g) => `${B.mult[g]} times your attack, every ${B.cd[g]} s`,
  say: (B, g) => `a perfect dodge sends Vorn down into the floor. He comes up behind whoever attacked you and cuts it for ${B.mult[g]} times your attack and ${B.stagger} Stagger. At most every ${B.cd[g]} s`,
};
TRAITS.vorn = { name: 'Blood on the Blade', step: 0.06, most: 5, keep: 4,
  say: T => `each hit he lands adds ${Math.round(T.step * 100)}% to his damage, up to +${Math.round(T.step * T.most * 100)}%, until he goes ${T.keep} s without landing one` };
SIGS.vorn = { name: 'Four Cuts', move: 'four', say: () => `cuts four times through everything round him, an X and then a cross: ${SIG_MULT} times his damage with each, and ${SIG_STAGGER} Stagger to the first enemy` };

// (his light, in shadow: the gold trim goes violet like the rest)
KITS.demon.lightS = { gold: '#c8b4ff' };

const DM_SHADE = { behind: 95, lane: 300, wide: 54 };

// ---------------------------------------------------------------- the body

// His movements without their events (nothing they set off in his fight happens for a shadow)
let dmShadeActs = null;
const dmQuietActs = () => dmShadeActs || (dmShadeActs = Object.fromEntries(Object.entries(DM_ACTS).map(([k, A]) => [k, A.ev ? { ...A, ev: null } : A])));
function dmShadeBody(x, y, dir) {
  const B = new DmBody(x, y);
  B.acts = dmQuietActs(); B.form = 2; B.home = { x, y }; B.noAura = true;
  B.play('rest2', dir);
  return B;
}

// The rig the monster code drives: his body. The monster says where it stands and which way it faces; the body
// walks, rests, or plays one of his movements at the time the monster's wind-up and strike say.
class DmShadeRig {
  constructor(x, y, ang) {
    Object.assign(this, { x, y, z: 0, vx: 0, vy: 0, face: ang, time: 0, paw: null, onStep: null, t: null });
    this.b = dmShadeBody(x, y, ang);
    this.J = this.b.rig.J;
    // (what the stock reactions read, should one ever ask)
    this.sp = { pose: {}, r: 30, h: 40, thigh: 12, shin: 12, upper: 12, fore: 12, shW: 7 };
  }
  get ang() { return this.face; }
  set ang(v) { this.face = v; }
  get spr() { return this.b.rig.spr; }
  set spr(v) { this.b.rig.spr = v; }
  pose(p) { return p; }
  reset(x, y, a) { this.x = x; this.y = y; this.face = a; const b = this.b; b.x = x; b.y = y; b.ang = b.dir = a; b.base = { x, y }; }
  squash() {}
  flinch() {}
  update(dt) {
    const b = this.b;
    this.time += dt;
    if (this.at !== undefined) { b.t = Math.max(0, this.at - dt); b.base = { x: this.x, y: this.y }; }
    else if (b.act.pose) { b.x = this.x; b.y = this.y; }
    else b.base = { x: this.x, y: this.y };
    b.dir += clamp(angDiff(b.dir, this.face), -7 * dt, 7 * dt);
    b.update(dt);
    this.J = b.rig.J;
  }
  lerpJ() { return this.J; }
}

// The part of each move the shadow plays: its movement, and the movement's times at the start of the wind-up, the
// blow, the end of the blow and the end of the recovery.
const DM_SHADE_ACTS = {
  cut: ['idle', 0.0, 0.58, 0.75, 1.35],
  behind: ['behind', 0.0, 1.12, 1.3, 2.0],
  four: ['four', 0.0, 0.5, 2.05, 2.9],
};

class DmShade extends Monster {
  update(dt) {
    super.update(dt);
    const R = this.rig, b = R.b, st = this.state, A = this.mv && DM_SHADE_ACTS[this.mv];
    R.x = this.x; R.y = this.y;
    const now = G.simTime;
    if (this.dmRise && now < this.dmRise.until) {
      // (his bond: coming up behind something, whatever he was doing)
      if (b.id !== 'behind' || this.actFor !== this.dmRise) { this.actFor = this.dmRise; b.go('behind', this.ang); }
      R.at = 1.0 + (now - this.dmRise.from);
    } else if (A && ['windup', 'strike', 'recover'].includes(st) && !this.dead) {
      const [id, a0, a1, a2, a3] = A;
      if (b.id !== id || this.actFor !== this.moveN) { this.actFor = this.moveN; b.go(id, this.lungeAng); }
      const W = this.windDur(), D = this.strikeDur || this.move.dur, rec = this.move.rec;
      R.at = st === 'windup' ? lerp(a0, a1, clamp(this.t / W, 0, 1)) : st === 'strike' ? lerp(a1, a2, clamp(this.t / D, 0, 1)) : lerp(a2, a3, clamp(this.t / rec, 0, 1));
    } else {
      R.at = undefined;
      const moving = Math.hypot(this.x - (this.lastX ?? this.x), this.y - (this.lastY ?? this.y)) / Math.max(dt, 1e-4);
      const want = !this.dead && moving > 30 && st === 'chase' ? 'walk2' : 'rest2';
      if (b.id !== want) b.go(want, b.dir);
      if (want === 'walk2') b.goK = clamp(moving / 40, 0.2, 6);
    }
    this.lastX = this.x; this.lastY = this.y;
    this.hidden = !this.dead && b.sink > 0.85;
    // black flame off him while he is in the floor
    if (b.sink > 0.05 && Math.random() < dt * 40) FX.bit(this.x + rand(-20, 20), this.y + rand(-12, 12), { z: rand(0, 60) * (1 - b.sink), vz: 60, grav: -30, life: rand(0.3, 0.6), cols: SHADE_BITS });
  }
  begin(name, tg) { this.moveN = (this.moveN || 0) + 1; super.begin(name, tg); }
  draw(ctx, alpha = 1) {
    const b = this.rig.b;
    if (!b.rig.J || b.alpha <= 0.01) return;
    let a = this.state === 'spawn' ? clamp(this.t / 0.5, 0, 1) : 1;
    if (this.dead && this.fade !== undefined) a = this.fade;
    a *= tempAlpha(this) * alpha;
    b.lit = this.lit;
    b.draw(ctx, { shadow: this.team === 'ally', noAura: true, alpha: a, eyeBright: this.state === 'windup' ? 2 : 1.4,
      tint: this.flash > 0 ? { color: '#ffffff', a: Math.min(0.5, this.flash * 7) } : this.shade ? { color: '#05030c', a: this.shade * 0.92 } : null });
  }
}

// a cut of his in the air, in shadow
const dmShadeArc = (m, o) => FX.slash({ x: m.x, y: m.y, ang: m.lungeAng, r: 180, w: 26, z: 46, sweep: 0.1, life: 0.3, cols: VS.cols, big: true, ...o });
// a straight cut through the air, centred on him
function dmShadeLine(m, g, L) { FX.cut(m.x, m.y, 44, Math.atan2(Math.sin(g) * TILT, Math.cos(g)), L * 2, 4, { c: '#f0e6ff', dark: '#24107a', life: 0.32 }); }
// his hits, counted for Blood on the Blade
function dmShadeStrike(m, shape, mult, o) {
  const T = TRAITS.vorn;
  return m.strike(shape, mult, { ...o, on: t => {
    if (o.on) o.on(t);
    if (m.bloodHit === m.moveN) return;   // (once a blow)
    m.bloodHit = m.moveN;
    m.blood = (G.simTime - (m.bloodAt ?? -99) < T.keep ? m.blood || 0 : 0);
    m.blood = Math.min(T.most, m.blood + 1); m.bloodAt = G.simTime;
  } });
}
// right behind something, a pace from its back (or the side he came from, if it doesn't face anywhere)
function dmBehind(m, tg, d = DM_SHADE.behind) {
  const a = tg.ang !== undefined && tg !== m ? tg.ang + Math.PI : angTo(m, tg) + Math.PI, q = { x: tg.x + Math.cos(a) * (tg.r + d), y: tg.y + Math.sin(a) * (tg.r + d), r: m.r };
  keepInRoom(q);
  return q;
}

KITS.vorn = {
  name: 'Vorn', cls: DmShade,
  get gate() { return GATES.moon ? GATES.moon.name : ''; },
  body: 'brute', boss: true, spawnT: 1.0, flairT: 1.4,
  gore: SHADE_BITS, hue: ['#8a6cff', '#f0e6ff', '#140a34'],
  def: { hp: 860, r: 26, s: 2.2, speed: 240, dmg: 27, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 130, far: 220, circle: 0.7, back: 0.5, face: true }, turn: 5, turnAim: 9, acc: 6,
  voice: { tell: 'dmDraw', attack: 'dmCut', yelp: 'dmGrunt', die: 'dmSink' },
  rig: (x, y, ang) => new DmShadeRig(x, y, ang),
  step() {},
  tick(m, dt) { if (Math.random() < dt * 1.4) FX.bit(m.x + rand(-30, 30), m.y + rand(-16, 16), { z: rand(10, 80), vz: 30, life: rand(0.6, 1.1), grav: 0, cols: SHADE_BITS }); },
  pose: () => ({}),
  dead: () => ({}),
  moves: {
    // the Idle Cut: a flick one-handed, a thin crescent in front
    cut: {
      range: [0, 190], wind: 0.45, lock: 0.75, dur: 0.17, rec: 0.6, weight: 3, firm: true,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 2.1, 190),
      go(m) { m.did = false; Sfx.play('dmCut', 0.6); },
      run(m) { if (m.did || m.t < 0.03) return; m.did = true; dmShadeArc(m, { a0: 1.05, a1: -1.05 }); dmShadeStrike(m, Shape.cone(m.x, m.y, m.lungeAng, 2.1, 190), 1.4, { kb: 180, stagger: 5, tier: 3 }); },
    },
    // Behind You (level 10): down into the floor, and up at its mark's back with a cut
    behind: {
      range: [0, 520], wind: 1.1, lock: 0.4, dur: 0.18, rec: 0.7, weight: 2, firm: true, lv: 10,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.5, 160),
      go(m) { m.did = false; },
      start(m) { m.moved = false; Sfx.play('dmSink', 0.6); },
      aim(m, k, dt, tg) {
        // (in the floor by now: he goes under to its back)
        if (m.moved || k < 0.55 || !tg || tg.dead) return;
        m.moved = true;
        shadeBurst(m.x, m.y, 10, 40, m.r);
        const q = dmBehind(m, tg);
        m.x = q.x; m.y = q.y; m.lungeAng = m.ang = angTo(q, tg);
        m.rig.reset(m.x, m.y, m.ang);
      },
      run(m, k, dt, tg) {
        if (m.did || m.t < 0.02) return;
        m.did = true;
        if (tg && !tg.dead) m.lungeAng = angTo(m, tg);
        Sfx.play('dmRise', 0.6); shadeBurst(m.x, m.y, 14, 60, m.r);
        dmShadeArc(m, { a0: 1.1, a1: -1.1, r: 160 });
        dmShadeStrike(m, Shape.cone(m.x, m.y, m.lungeAng, 1.5, 160), 1.9, { kb: 220, stagger: 8, tier: 3 });
      },
    },
    // Four Cuts, his signature: an X, then a cross, each straight through him and out both sides
    four: {
      range: [0, 260], wind: 0.5, lock: 0.9, dur: 1.55, rec: 0.85, weight: 0, firm: true, sig: true,
      shape: m => Shape.lane(m.x - Math.cos(m.lungeAng) * DM_SHADE.lane, m.y - Math.sin(m.lungeAng) * DM_SHADE.lane, m.lungeAng, DM_SHADE.lane * 2, DM_SHADE.wide),
      go(m) { m.cuts = 0; Sfx.play('dmDraw', 0.6); },
      run(m) {
        const at = [0.05, 0.45, 1.1, 1.5], turn = [0.785, -0.785, 0, Math.PI / 2];
        while (m.cuts < 4 && m.t >= at[m.cuts]) {
          const g = m.lungeAng + turn[m.cuts], L = DM_SHADE.lane;
          m.cuts++;
          m.hits.clear();
          dmShadeLine(m, g, L); Sfx.play('dmCut', 0.7);
          dmShadeStrike(m, Shape.lane(m.x - Math.cos(g) * L, m.y - Math.sin(g) * L, g, L * 2, DM_SHADE.wide), 1.0, { kb: 140, stagger: 4, tier: 3, ang: g });
        }
      },
    },
  },
};
// Blood on the Blade: each hit he lands adds to the next, from level 5
{
  const tk = Wolf.prototype.traitK;
  Wolf.prototype.traitK = function (t) {
    const k = tk.call(this, t), T = TRAITS.vorn;
    if (this.type !== 'vorn' || !this.sh || this.sh.level < 5) return k;
    const n = G.simTime - (this.bloodAt ?? -99) < T.keep ? this.blood || 0 : 0;
    return k * (1 + T.step * n);
  };
}

// Behind You, the bond: he goes into the floor where he stands and comes up at the attacker's back
{
  const bd = Player.prototype.bondDodge;
  Player.prototype.bondDodge = function (src) {
    bd.call(this, src);
    const w = bondNow('vorn');
    if (!w || !src || src.dead || !G.enemies.includes(src) || G.simTime < this.bondAt || w.sig) return;
    const B = BONDS.vorn, me = this, g = w.grade;
    this.bondAt = G.simTime + B.cd[g];
    shadeBurst(w.x, w.y, 12, 50, w.r);
    Sfx.play('dmSink', 0.7);
    G.projectiles.push({
      x: w.x, y: w.y, z: 0, t: 0, dead: false, done: false,
      update(dt) {
        this.t += dt;
        if (w.dead || src.dead) { this.dead = true; return; }
        // (he is already under: he moves, and rises)
        if (!this.done && this.t >= 0.12) {
          this.done = true;
          const q = dmBehind(w, src);
          w.x = q.x; w.y = q.y; w.ang = w.lungeAng = angTo(q, src); w.rig.reset(w.x, w.y, w.ang);
          w.dmRise = { from: G.simTime, until: G.simTime + 0.9 };
          if (w.state === 'windup' || w.state === 'strike') { w.stop(); w.releaseToken && w.releaseToken(); w.state = 'chase'; w.t = 0; }
        }
        if (this.done && this.t >= 0.28) {
          this.dead = true;
          Sfx.play('dmRise', 0.7); Sfx.play('dmCut', 0.8);
          shadeBurst(w.x, w.y, 16, 70, w.r);
          FX.slash({ x: w.x, y: w.y, ang: w.ang, r: 160, w: 26, z: 46, sweep: 0.1, life: 0.3, cols: VS.cols, big: true, a0: 1.1, a1: -1.1 });
          me.strike(src, me.atkP * B.mult[g], { id: 'BEHIND', echo: true, stagger: B.stagger, kb: 200, tier: 3, ang: w.ang }, true);
        }
      },
      draw() {},
    });
  };
}

// ---------------------------------------------------------------- his Arise (arise.js)
//
// He went down into his own shadow, so there is no body to burn: the black flame gathers on the floor where he
// went, and he is called back up out of it. Close, and each surge is him pulling himself back down: held, he is
// hauled up a little more; slipped, he goes deeper. Free: he laughs, sinks out of reach, and his shadow slides
// off into a pillar's. His: he comes up all the way, opens his wings, and goes down on one knee.

const DM_RISE = { look: 0.6, wings: 0.5, kneel: 1.5, pool: 66 };

// Coming up out of the floor: up 0 (all the way under) to 1 (standing); strain 0 to 1 (pulling himself down)
const DM_SUNK2 = { ...DM_IDLE2, crouch: 14, lean: 0.34, head: -0.1, hR: { f: 8, s: 16, u: -34 }, wy: 0.4, wp: -1.3, hL: { f: 8, s: -14, u: -34 }, vy: -0.4, vp: -1.3,
  bR: { f: 4, s: 22, u: -26 }, bL: { f: 4, s: -22, u: -26 }, xy: 0.6, xp: -1.3, yy: -0.6, yp: -1.3, spread: 0.1 };
function dmMix(a, b, k) {
  const P = { ...a };
  for (const n in b) {
    if (typeof b[n] === 'number' && typeof a[n] === 'number') P[n] = lerp(a[n], b[n], k);
    else if (b[n] && b[n].f !== undefined && a[n] && a[n].f !== undefined) P[n] = { f: lerp(a[n].f, b[n].f, k), s: lerp(a[n].s, b[n].s, k), u: lerp(a[n].u, b[n].u, k) };
    else if (k > 0.5) P[n] = b[n];
  }
  return P;
}
DM_ACTS.xrise = {
  form: 2, name: 'Called up', loop: 99,
  pose: T => {
    const up = clamp(T.up || 0, 0, 1), st = T.strain || 0;
    const P = dmMix({ ...DM_ZERO, ...DM_SUNK2 }, { ...DM_ZERO, ...DM_IDLE2, spread: T.spreadTo === undefined ? 0.55 : T.spreadTo }, smooth(up));
    // pulling himself back down: lower, the back hands pressed to the floor, the head up at the hunter
    P.crouch += st * 4; P.head -= st * 0.08; P.lean += st * 0.06;
    P.bR = { ...P.bR, u: P.bR.u - st * 8 }; P.bL = { ...P.bL, u: P.bL.u - st * 8 };
    P.sink = 1 - up; P.mood = T.grin ? 'grin' : undefined;
    return dmBreathe(P, T.clock, 0.5);
  },
};
// on one knee, the sword's point on the floor, the wings folding
DM_ACTS.xkneel = {
  form: 2, name: 'Kneels', dur: 1.5,
  keys: [
    { t: 0, p: { form: true, spread: 1.1 } },
    { t: 0.45, p: { crouch: 5, lean: 0.12, head: 0.12, spread: 0.9 } },
    { t: 1.1, p: { crouch: 22, lean: 0.3, head: 0.34, stand: null, gnd: [[12, 7, 0], [-18, -6, 0]], hR: { f: 18, s: 10, u: -24 }, wy: 0.2, wp: -1.45, hL: { f: 14, s: -8, u: -26 }, vy: -0.4, vp: -1.3,
      bR: { f: -6, s: 20, u: -6 }, bL: { f: -6, s: -20, u: -6 }, xy: 1.2, xp: -1.2, yy: -1.2, yp: -1.2, spread: 0.15 } },
    { t: 1.5, p: { head: 0.38, spread: 0.1 } },
  ],
};
// the nearest pillar's foot (where his shadow goes when he gets away)
const dmPillarNear = o => { let best = null, bd = 1e9; for (const [x, y] of DM_PILLARS) { const q = { x: PIT.cx + x, y: PIT.cy + y + 40 }, d = dist(q, o); if (d < bd) { bd = d; best = q; } } return best || { x: o.x, y: o.y + 300 }; };

{
  const VP = Vorn.prototype;
  Object.defineProperty(VP, 'ariseType', { get() { return 'vorn'; }, configurable: true });
  Object.defineProperty(VP, 'ariseOwn', { get() { return true; }, configurable: true });
  Object.defineProperty(VP, 'ariseKeeps', { get() { return true; }, configurable: true });
  Object.defineProperty(VP, 'ariseTimes', { get() { return G.cine && G.cine.willing ? { howl: 3.9, end: 5.8, ash: 1.0 } : { howl: SURGE.top + DM_RISE.look + DM_RISE.wings + 0.4, end: SURGE.top + DM_RISE.look + DM_RISE.wings + DM_RISE.kneel + 1.0, ash: 1.0 }; }, configurable: true });
  VP.ariseY = function () { return this.shade ? this.shade.y : this.y; };
  VP.ariseAshAt = function () { return this.pool || this; };
  VP.ariseGrip = function () { const S = this.shade, J = S && S.rig.J; return S && S.sink < 0.7 && J && J.chest ? { ...J.chest } : { x: (this.pool || this).x, y: (this.pool || this).y, u: 6 }; };
  // it remembers him: he is already half out of the floor, grinning, when the hunter gets there
  VP.ariseOpen = function (c) { c.dmKnows = true; Sfx.play('dmLaugh', 0.4); };
  VP.ariseSurge = function (c, i, what) {
    if (what === 'tell') { this.strainTo = 1; Sfx.play('dmSink', 0.5); }
    // each surge: he pulls himself down into the floor a little way
    if (what === 'land') { this.dip = 0.3; Sfx.play('dmGrind', 0.6); FX.ring(this.x, this.y, 10, 120, '#8a6cff', 0.35, 6); }
    if (what === 'held') { this.strainTo = 0; this.dip = 0; Sfx.play('dmClank', 0.8); if (this.shade) shadeBurst(this.shade.x, this.shade.y, 16, 80, 26); }
    if (what === 'slip') { this.strainTo = 0.4; this.dip = 0.18; }
  };
  // he gets away: he laughs, goes under, and his shadow slides off into a pillar's
  VP.ariseBreak = function (c) {
    const p = G.player, a = angTo(this, p);
    Sfx.play('ariseBreak'); Sfx.play('dmLaugh', 0.6); Sfx.play('dmSink'); Cam.shake(12, 0.5); Cam.punch(-0.05);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    this.away = { t: 0, from: { x: this.x, y: this.y }, to: dmPillarNear(this) };
    this.grin = true;
    p.kx = Math.cos(a) * 220; p.ky = Math.sin(a) * 220; p.gest = null; p.hurtFwd = false;
    return true;
  };
  // he rises: all the way out, and the wings open
  VP.ariseWon = function (c) {
    const S = this.shade;
    Sfx.play('arise'); Sfx.play('dmWave', 0.6); Cam.shake(16, 0.5); Cam.punch(0.05);
    if (S) { FX.ring(S.x, S.y, 20, 380, '#b49cff', 0.7, 12); shadeBurst(S.x, S.y, 30, 160, 40); }
    return true;
  };

  VP.ariseStep = function (k, dt, c) {
    const p = G.player;
    if (!this.shade) {
      const S = (this.shade = dmShadeBody(this.x, this.y, angTo(this, p)));
      S.go('xrise', angTo(this, p)); S.up = c && c.dmKnows ? 0.35 : 0; S.strain = 0;
      this.pool = { x: this.x, y: this.y, r: 0 };
      this.grin = !!(c && c.dmKnows);
    }
    const S = this.shade, f = c ? c.t - SURGE.turn : -9, P = this.pool;
    // black flame gathers on the floor where he went down, into a pool
    P.r = chase(P.r, k > 0.3 ? DM_RISE.pool : 0, 3, dt);
    if (k > 0.3 && k < 2.6 && !ariseBurnt(c)) {
      const h = clamp((k - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 30;
      for (; this.lick > 1; this.lick--) { const q = rand(TAU), r = rand(4, P.r + 6); FX.flame(P.x + Math.cos(q) * r, P.y + Math.sin(q) * r * 0.7, { h: lerp(16, 70, h) * rand(0.7, 1.2), w: rand(7, 11), life: rand(0.4, 0.8), rise: 30 + h * 40 }); }
    }
    // how far out of the floor he is
    this.dip = Math.max(0, (this.dip || 0) - dt * 0.6);
    S.strain = chase(S.strain || 0, this.strainTo || 0, 6, dt);
    let up;
    if (!c || c.willing || c.kind === 'won') up = clamp((k - SURGE.from) / (SURGE.top + 0.4 - SURGE.from), 0, 1);
    else if (c.kind === 'lost') up = Math.max(0, (S.up || 0) - dt * 1.6);
    else up = c.t < SURGE.fire ? clamp((c.t - 0.8) / 0.6, 0, 1) * 0.3 : clamp(lerp(0.15, 0.85, c.lv) - this.dip, 0, 1);
    if (c && c.dmKnows && (!c.willing || k < SURGE.from)) up = Math.max(up, c.kind === 'lost' && f > 0 ? 0 : 0.35);
    S.up = c && c.kind === 'fight' ? chase(S.up || 0, up, 8, dt) : up;
    S.grin = this.grin || (c && c.kind === 'fight' && c.t > SURGE.fire);
    // he gets away: down, and the pool goes off to the nearest pillar
    if (this.away && f > 0.3) {
      const A = this.away, q = smooth(clamp((f - 0.3) / 0.9, 0, 1));
      P.x = lerp(A.from.x, A.to.x, q); P.y = lerp(A.from.y, A.to.y, q);
      P.r = DM_RISE.pool * (1 - smooth(clamp((f - 1.1) / 0.6, 0, 1)));
      S.x = P.x; S.y = P.y;
    }
    // his: after he is out, a look at the hunter, the wings open, and down on one knee
    const r = k - SURGE.top;
    const kneel = c && (c.willing ? k > SURGE.top + 1.2 : c.kind === 'won' && r > DM_RISE.look + DM_RISE.wings);
    S.spreadTo = c && c.kind === 'won' && !c.willing && r > DM_RISE.look ? 1.15 : 0.55;
    if (kneel && S.id !== 'xkneel') S.go('xkneel', S.dir);
    S.dir += clamp(angDiff(S.dir, angTo(S, p)), -4 * dt, 4 * dt);
    if (S.id === 'xrise') { S.x = P.x; S.y = P.y; } else S.base = { x: P.x, y: P.y };
    S.update(dt);
    if (S.sink > 0.05 && S.sink < 0.95 && Math.random() < dt * 30) FX.bit(S.x + rand(-20, 20), S.y + rand(-12, 12), { z: rand(0, 50), vz: 80, grav: -30, life: rand(0.3, 0.7), cols: SHADE_BITS });
  };

  VP.drawArise = function (ctx, k, c) {
    const S = this.shade, P = this.pool;
    // the pool he is in: black, with a violet edge that brightens as he pulls
    if (P && P.r > 1) {
      const L = PixLayer.begin(ctx), [X, Y] = thScr(P.x, P.y, 0), R = P.r * ART_S, Ry = R * TILT, st = S ? S.strain || 0 : 0;
      const dark = packRGB(5, 2, 15), deep = packRGB(28, 16, 96), edge = st > 0.5 ? packRGB(180, 156, 255) : packRGB(124, 92, 255);
      for (let y = -Math.ceil(Ry); y <= Ry; y++) {
        const w = Math.round(R * Math.sqrt(Math.max(0, 1 - (y / Ry) ** 2)));
        if (w < 1) continue;
        L.row(Math.round(X - w), Math.round(Y + y), w * 2 + 1, Math.abs(y) > Ry - 2 ? deep : dark);
        L.dot(Math.round(X - w), Math.round(Y + y), edge); L.dot(Math.round(X + w), Math.round(Y + y), edge);
      }
      L.end();
    }
    if (!S || !S.rig.J) return;
    let a = clamp((k - 2.0) / 0.5, 0, 1);
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.8 : 0);
    if (c && c.kind === 'lost') a *= 1 - smooth(clamp((c.t - SURGE.turn - 0.6) / 0.6, 0, 1));
    if (a > 0.01) S.draw(ctx, { shadow: true, noAura: true, alpha: Math.ceil(a * 8) / 8, eyeBright: 1.5 + a });
  };
}

// (the hilt he left is gone once he is a shadow)
{
  const dr = Vorn.prototype.draw;
  Vorn.prototype.draw = function (ctx, alpha) { if (this.shade && G.cine && G.cine.kind !== 'lost' && (G.cine.k || 0) > SURGE.top + 0.4) this.body.fx.blades = []; return dr.call(this, ctx, alpha); };
}

// ---------------------------------------------------------------- Crossed Blades (the Throne's socket for him)
// A counter on a boss leaves it open to the hunter: it takes more from him for a few seconds (data/talents.js)
{
  const st = Player.prototype.strike;
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    const on = tal('rCrossed') && e && e.isBoss, C = TN.crossed;
    if (on && e.crossedT > G.simTime) dmg *= C.k[gradeOf('vorn')];
    const n = G.run ? G.run.counters || 0 : 0;
    const r = st.call(this, e, dmg, a, isSkill);
    if (on && G.run && (G.run.counters || 0) > n) {
      e.crossedT = G.simTime + C.time;
      const h = e.head || e;
      FX.cut(h.x, h.y, 70, 0.785, 90, 3, { c: '#f0e6ff', dark: '#24107a', life: 0.35 }); FX.cut(h.x, h.y, 70, -0.785, 90, 3, { c: '#f0e6ff', dark: '#24107a', life: 0.35 });
      Sfx.play('dmClank', 0.7);
    }
    return r;
  };
}
