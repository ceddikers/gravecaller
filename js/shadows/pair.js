'use strict';
// Pair skills (docs/plan/17, section 9): the hunter and his lead boss shadow do one move together, touching and working
// off each other. Each boss shadow has one. They are paid for with the Pair bar (under the crown), which fills through a
// fight and for spending the crown, and used with their own key (binds.js 'pair'). While one plays, neither of them can
// be hurt (but a boss's mechanic can) and the fight goes on round them. Rourke's gift: nothing about them shows before
// he is beaten, nor until a boss shadow leads. In an exam, the one boss shadow he brings.
//
// The user's picks for all ten are in the plan; this file has the bar, the key and the ones built so far.

// The bar (the user, 2026-12-07): it fills by itself through a fight (fill seconds from empty, while anything hostile
// is standing), and faster for spending the crown: a piece of it for every signature paid for, any shadow's. Aimed at
// two or three uses in a boss fight, each a big hit. together: a hit by him and a hit by the lead on the same enemy
// within gap seconds (at most every cd seconds) adds a little too. grade: how much harder it lands at each of the
// shadow's grades; power: how much harder every pair skill lands than its numbers say.
const PAIR = { max: 100, fill: 95, crown: 22, together: 1, gap: 1, cd: 0.25, grade: [1, 1.15, 1.3, 1.5, 1.75], power: 1.6, col: '#8a6cff' };
const PAIRS = {};

const Pair = {
  lastT: -9,   // when the last together counted
  barAt: null, // where the bar was drawn, for the tutorial

  // The lead boss shadow standing now, if it has a pair skill
  lead() {
    if (!G.save || G.state !== 'run' || !pairUnlocked()) return null;
    // in an exam he brings one boss shadow (exam.js), lead or not: that one
    if (G.exam) return G.allies.find(a => a.sh && PAIRS[a.sh.type] && !a.dead && !a.temp) || null;
    const sh = leadOf(G.save.shadows);
    if (!sh || !PAIRS[sh.type]) return null;
    return G.allies.find(a => a.sh === sh && !a.dead && !a.temp) || null;
  },
  gain(n) {
    const p = G.player;
    if (!p || p.dead || p.state === 'pair' || !this.lead()) return;
    const was = p.pairG;
    p.pairG = Math.min(PAIR.max, p.pairG + n);
    if (was < PAIR.max && p.pairG >= PAIR.max) { p.pairFull = 0.8; Sfx.play('crown'); FX.ring(p.x, p.y, 10, 80, PAIR.col, 0.4, 5); }
  },
  together(e) {
    if (G.simTime - this.lastT < PAIR.cd) return;
    this.lastT = G.simTime;
    this.gain(PAIR.together);
  },

  // The key: with the bar full and the lead standing, they go
  use() {
    if (!pairUnlocked()) return false;
    const p = G.player, w = this.lead();
    if (!w || p.pairG < PAIR.max || p.state === 'pair' || !(p.state === 'move' || p.canAct('skill')) || p.wrap || (PAIRS[w.type].can && !PAIRS[w.type].can(p, w))) { Sfx.play('deny'); return false; }
    if (p.state === 'attack') p.endAttack();
    p.state = 'pair'; p.t = 0; p.pairG = 0; p.buf = null;
    const P = p.pairOn = { def: PAIRS[w.type], w, t: 0, ang: p.aim, k: (PAIR.grade[w.grade || 0] || 1) * PAIR.power, hit: new Set() };
    w.pairOn = P;
    if (w.kit) w.stop(); else { w.move = null; w.rig.paw = null; }
    w.sig = null; w.sigNext = null;
    P.def.start(p, w, P);
    Sfx.play('pairGo');
    FX.ring(p.x, p.y, 10, 120, PAIR.col, 0.45, 8);
    return true;
  },
  end(p) {
    const P = p.pairOn;
    if (!P) return;
    if (P.def.end) P.def.end(p, P.w, P);
    P.w.pairOn = null;
    p.pairOn = null; p.state = 'move'; p.z = 0; p.dY = 0; p.clearT = 0.25; p.clearAng = P.ang;
  },
};

const kdRoll0 = Player.prototype.kdRoll, pairHit0 = Player.prototype.takeHit;
Object.assign(Player.prototype, {
  pairG: 0, pairFull: 0,
  updatePair(dt) {
    const P = this.pairOn;
    if (!P || P.w.dead) { Pair.end(this); return; }
    P.t += dt;
    this.vx = this.vy = this.kx = this.ky = 0;
    P.def.step(this, P.w, P, dt);
    if (P.t >= P.dur) Pair.end(this);
  },
  // Nothing touches him while it plays except a boss's mechanic (a hit with opts.mech): that knocks him out of it
  takeHit(dmg, src, opts = {}) {
    if (this.state === 'pair' && this.pairOn) { if (!opts.mech) return null; Pair.end(this); }
    return pairHit0.call(this, dmg, src, opts);
  },
  kdRoll() { const P = this.pairOn; return this.state === 'pair' && P ? (P.def.roll ? P.def.roll(this, P) : 0) : kdRoll0.call(this); },
  pairPose(base) { const P = this.pairOn; return P ? P.def.pose(this, P, base) : base; },
});

// A hit of his, or of the lead's, on something the other hit a moment ago
{
  const strike0 = Player.prototype.strike;
  Player.prototype.strike = function (e, dmg, a, isSkill) {
    const r = strike0.call(this, e, dmg, a, isSkill);
    if (r && e && this.state !== 'pair') { if (G.simTime - (e.shTouch || -9) < PAIR.gap) Pair.together(e); e.pTouch = G.simTime; }
    return r;
  };
  const landed0 = allyLanded;
  allyLanded = (src, t) => {
    landed0(src, t);
    if (!src || !src.sh || src.pairOn || src !== Pair.lead()) return;
    if (G.simTime - (t.pTouch || -9) < PAIR.gap) Pair.together(t);
    t.shTouch = G.simTime;
  };
  // the lead's signature
  const sig0 = trySignature;
  // a signature paid for with the crown, by any shadow (not one set off free by another's)
  trySignature = w => { const paid = !!(w.sigNext && !w.sigNext.free); sig0(w); if (paid && w.sig) Pair.gain(PAIR.crown); };
  // the key (read with the Command key, in real time)
  const cmd0 = updateCommand;
  updateCommand = rdt => {
    cmd0(rdt);
    const p = G.player;
    if (G.sub !== 'play' || !p || p.dead || G.lockInput) return;
    p.pairFull = Math.max(0, p.pairFull - rdt);
    // it fills by itself while there is a fight on (not during one of its own moves)
    if (p.state !== 'pair' && G.enemies.some(e => !e.dead && !e.hidden && !e.ally && e.team !== 'ally' && e.state !== 'corpse')) Pair.gain(PAIR.max / PAIR.fill * rdt);
    if (Bind.pressed('pair')) { Bind.eat('pair'); Pair.use(); }
  };
  // a shadow in a pair skill is moved by it, and can't be hurt (wolves, monsters, and every kind with a class of its own)
  for (const cls of new Set([Wolf, Monster, ...Object.values(KITS).map(k => k.cls).filter(Boolean)])) {
    const P_ = cls.prototype;
    if (Object.prototype.hasOwnProperty.call(P_, 'update')) { const up0 = P_.update; P_.update = function (dt) { return this.pairOn && !this.dead ? pairShadowStep(this, this.pairOn, dt) : this.pairHeld && !this.dead ? pairHeldStep(this, dt) : up0.call(this, dt); }; }
    if (Object.prototype.hasOwnProperty.call(P_, 'takeHit')) { const hit0 = P_.takeHit; P_.takeHit = function (dmg, src, opts) { return this.pairOn || (this.pairHeld && !this.pairHeld.open) ? null : hit0.call(this, dmg, src, opts); }; }
    // knocked down out of a pair skill that stuns: it stays down that long
    if (Object.prototype.hasOwnProperty.call(P_, 'land')) { const land0 = P_.land; P_.land = function (...a) { const r = land0.apply(this, a); if (this.pairStun) { this.downT = Math.max(this.downT || 0, this.pairStun); this.pairStun = 0; } return r; }; }
  }
}

// One step of a shadow in a pair skill: the move places it and says where it faces; a move with its own poses for it
// (shadowPose) gives them, otherwise it animates as its state says.
function pairShadowStep(w, P, dt) {
  const ox = w.x, oy = w.y;
  w.flash -= dt; w.t += dt;
  const face = P.def.shadow(w, P, dt);
  if (face !== null && face !== undefined) w.steer(face, dt, P.def.turn || 16, 3);
  if (!P.def.shadowPose) { w.animate(dt, ox, oy, null); return; }
  const R = w.rig, vx = (w.x - w.lx) / dt, vy = (w.y - w.ly) / dt, jump = Math.hypot(vx, vy) > 2600;
  w.lx = w.x; w.ly = w.y;
  R.x = w.x; R.y = w.y; R.z = w.z + (w.hopZ || 0); R.vx = jump ? 0 : vx; R.vy = jump ? 0 : vy; R.ang = w.ang;
  R.t = R.pose(P.def.shadowPose(w, P));
  R.update(dt);
}
// One step of an enemy a pair skill holds (wrapped, carried): the skill moves it; it only ticks over.
function pairHeldStep(e, dt) {
  const H = e.pairHeld, ox = e.x, oy = e.y;
  e.flash -= dt; e.t += dt; e.kx = e.ky = 0;
  H.step(e, dt);
  if (!e.hidden) e.animate(dt, ox, oy, null);
}
// The enemy nearest where he points, within reach; a boss only if there is nothing else
function pairPick(p, reach, bossFirst) {
  let best = null, bs = 1e9;
  for (const e of G.enemies) {
    if (e.dead || e.hidden || e.pairHeld || ['corpse', 'dying', 'intro', 'spawn'].includes(e.state)) continue;
    const d = dist(p, e) - e.r;
    if (d > reach) continue;
    const s = d * (1 + Math.abs(angDiff(p.aim, angTo(p, e))) * 1.4) + (e.isBoss ? (bossFirst ? -300 : 2000) : 0);
    if (s < bs) { bs = s; best = e; }
  }
  return best;
}
// Brings a shadow to a spot for a pair skill: through the dark, if it is anywhere else.
function pairBring(w, x, y, ang) {
  if (Math.hypot(w.x - x, w.y - y) <= 50) return;
  const from = { x: w.x, y: w.y };
  w.x = w.lx = x; w.y = w.ly = y; w.kx = w.ky = 0; w.ang = ang;
  w.rig.reset(w.x, w.y, w.ang); w.rig.update(STEP);
  shadeStreak(from, w); shadeBurst(from.x, from.y, 12, 60, w.r); shadeBurst(x, y, 10, 50, w.r);
}

// Holds a boss (or a big enemy) where it stands for t seconds: whatever it was doing is cut off as a part break cuts it
// (jarBoss), and it starts nothing new until the hold ends. A mechanic or anything staged can't be held, and a hold
// ends the moment one starts.
function pairPin(b, t) {
  if (!b || b.dead || b.staged || b.hidden || b.mech) return false;
  if (typeof jarBoss === 'function' && b.jar) jarBoss(b);
  b.pairPin = { until: G.simTime + t, x: b.x, y: b.y };
  const proto = Object.getPrototypeOf(b);
  if (!Object.prototype.hasOwnProperty.call(proto, 'pairPinned')) {
    const up0 = proto.update;
    proto.update = function (...a) {
      const r = up0.apply(this, a), q = this.pairPin;
      if (q) {
        if (G.simTime >= q.until || this.dead || this.staged || this.mech) this.pairPin = null;
        else { this.x = q.x; this.y = q.y; if (typeof this.gapT === 'number') this.gapT = Math.max(this.gapT, q.until - G.simTime); }
      }
      return r;
    };
    proto.pairPinned = true;
  }
  return true;
}

// Pair skills are the gift for first beating Rourke, the D-rank exam (the user, 2026-12-07); hidden until then.
function pairUnlocked(s = G.save) { return !!(s && s.bosses && s.bosses.rourke && s.bosses.rourke.clears); }
// ...and his results say so, the once, in a panel under the window
{
  const passed0 = examPassed, draw0 = drawExamPassed;
  examPassed = function () {
    const had = pairUnlocked();
    passed0();
    if (G.exam && G.exam.passed && !had && pairUnlocked()) G.exam.pairGift = true;
  };
  drawExamPassed = function () {
    draw0();
    if (!G.exam || !G.exam.pairGift) return;
    // (under the window: there is no room at its sides)
    const w = 560, h = 150, x = (VW - w) / 2, y = 170 + 356 + 12;
    panel(x, y, w, h, 'NEW: PAIR SKILLS');
    ['The Pair bar under the crown fills through a fight, and', 'faster when you spend Authority. When it is full, press', `${Bind.label('pair')} and you and your lead boss shadow move together.`]
      .forEach((l, i) => txt(l, VW / 2, y + 80 + i * 22, 12, '#e4d8ff', 'center', 600, 1));
  };
}

// The bar under the crown (ui.js): thin, in the shadow's colour, full and lit when it can be used
function drawPairBar(x, y) {
  const p = G.player, w = Pair.lead();
  Pair.barAt = null;
  if (!w || !p) return;
  const W = 60, k = clamp(p.pairG / PAIR.max, 0, 1), full = k >= 1, hot = full && Math.floor(G.time * 6) % 2 === 0;
  Pair.barAt = [x - 6, y - 6, W + 12, 22];
  box(x - 2, y - 2, W + 4, 10, '#03040f');
  box(x, y, W, 6, '#1a1438');
  box(x, y, Math.round(W * k / 2) * 2, 6, full ? (hot ? '#e8dcff' : '#b49cff') : PAIR.col);
  box(x, y, Math.round(W * k / 2) * 2, 2, full ? '#ffffff' : '#b49cff');
  if (full) txt(Bind.label('pair'), x + W / 2, y + 18, 10, '#e8dcff', 'center', 800, 0, 'line');
}

TUT_FIGHT.pair = {
  title: 'PAIR SKILL', at: () => Pair.barAt, when: c => !!Pair.lead() && c.p.pairG >= PAIR.max,
  say: () => ['The bar under the crown fills through a fight, and faster each time you spend Authority (the crown) on a signature.', `${Bind.label('pair')}: you and your lead boss shadow do a move together. Neither of you can be hurt while it plays.`],
};

// ---------------------------------------------------------------- the moves

// The hunter riding: low, feet apart along the wolf's back, weight forward. The cuts use his light attacks' upper body
// with this stance under them.
const RIDE_ST = stn(7, 1, 7, 3, [10, -4], [-10, 4]);
const RIDE_FEET = { L: { f: 11, s: -5, u: 0 }, R: { f: -11, s: 5, u: 0 } };
const PAIR_POSES = {
  ride: pz({ st: RIDE_ST, crouch: 15, leanF: 0.42, twist: 0.35, hR: { f: 0, s: 18, u: 44 }, hL: { f: 14, s: -14, u: 52 }, bYaw: 2.7, bPitch: -0.35, k: 2.4, feet: RIDE_FEET }),
  tuck: pz({ st: stn(6, 2, 8, 4, [9, -4, 12], [7, 4, 14]), crouch: 22, leanF: 0.65, twist: 0.1, hR: { f: 14, s: 14, u: 42 }, hL: { f: 16, s: -12, u: 40 }, bYaw: 2.6, bPitch: -0.4, k: 3 }),
  hop: pz({ st: stn(10, 0, 2, 0, [6, -5, 14], [-4, 5, 20]), crouch: 12, leanF: 0.2, twist: 0.2, hR: { f: 2, s: 20, u: 56 }, hL: { f: 10, s: -22, u: 70 }, bYaw: 2.6, bPitch: -0.1, k: 2.6 }),
};
// a light attack's upper body over the riding stance
function onBack(P) {
  const p = clonePose(P);
  p.st = RIDE_ST; p.feet = { L: { ...RIDE_FEET.L }, R: { ...RIDE_FEET.R } };
  p.crouch = Math.max(p.crouch, 12); p.leanF = Math.max(p.leanF, 0.25);
  return p;
}

// Run Down (Ashfang): the wolf comes up behind him and howls while he backflips onto its back (the user's opening,
// 2026-12-07); then they tear down a lane while he cuts to both sides; he vaults off its shoulders into a falling heavy
// attack at the end.
// flip: when his backflip starts and lands; howl: when the howl goes out; go: when they set off.
// speed: the wolf's, along the lane; most: the lane's longest; vault: how far ahead of the wolf he lands.
const RUNDOWN = { peel: 230, sit: 5, flip: [0.14, 0.56], flipH: 85, howl: 0.56, go: 0.95, back: 80, speed: 660, most: 560, least: 120, vault: 170, air: 0.42, hop: 70, apex: 105, land: 0.34,
  cut: { mult: 1.5, reach: 190, stagger: 5, kb: 280, tier: 2 }, trample: { mult: 3, kb: 420, stagger: 6, tier: 3 },
  fall: { id: 'GRAVE', mult: 6.5, r: 200, stagger: 22, kb: 560, tier: 4 }, skid: 0.45 };

PAIRS.ashfang = {
  name: 'Run Down',
  // the lane: toward the cursor, as far as the room allows; a boss on it is where he comes down
  start(p, w, P) {
    const R = RUNDOWN, a = P.ang, c = Math.cos(a), s = Math.sin(a), q = { x: p.x, y: p.y, r: w.r };
    let L = R.most;
    for (let d = 20; d <= R.most + R.vault; d += 20) {
      q.x = p.x + c * d; q.y = p.y + s * d;
      const bx = q.x, by = q.y;
      keepInRoom(q);
      if (Math.hypot(q.x - bx, q.y - by) > 4) { L = Math.max(R.least, d - R.vault - 30); break; }
    }
    for (const e of G.enemies) {
      if (e.dead || e.hidden || !e.isBoss) continue;
      const f = (e.x - p.x) * c + (e.y - p.y) * s, side = Math.abs(-(e.x - p.x) * s + (e.y - p.y) * c);
      if (f > 0 && side < e.r + 40) L = Math.min(L, Math.max(R.least * 0.5, f - e.r * 0.5 - R.vault));
    }
    P.L = L; P.ride = (L + R.back) / R.speed;
    P.t1 = R.go; P.t2 = P.t1 + P.ride; P.t3 = P.t2 + R.air; P.dur = P.t3 + R.land;
    P.o = { x: p.x, y: p.y }; P.c = c; P.s = s;
    P.peel = c > 0.15 ? -1 : c < -0.15 ? 1 : s > 0 ? 1 : -1;   // (away up the screen, so it never hides where he lands)
    P.cuts = Math.max(2, Math.min(5, Math.round(P.ride / 0.17))); P.cutN = 0;
    // the wolf comes from behind him: through the dark if it is anywhere else
    pairBring(w, p.x - c * R.back, p.y - s * R.back, a);
    w.state = 'howl'; w.t = 0; w.z = 0; w.lungeAng = a; w.ang = a;
    Sfx.play('growl', w.def.s);
    p.thU = a; p.atkAng = a;
  },
  // where the wolf is on the lane at time t, from his start
  along(P, t) {
    const R = RUNDOWN;
    if (t < P.t1) return -R.back;
    if (t < P.t2) return -R.back + R.speed * (t - P.t1);   // (it springs off at full speed)
    const k = clamp((t - P.t2) / R.skid, 0, 1);
    return P.L + R.speed * 0.6 * R.skid * 0.5 * (2 * k - k * k);   // slowing
  },
  at(P, d, side = 0) { return { x: P.o.x + P.c * d - P.s * side, y: P.o.y + P.s * d + P.c * side }; },
  // once he is off, it swings away to one side so he comes down clear of it
  aside(P, t) { return t < P.t2 ? 0 : RUNDOWN.peel * P.peel * smooth(clamp((t - P.t2) / RUNDOWN.skid, 0, 1)); },
  // where he stands on its back: over the middle of the drawn body, a little toward the hips
  seat(w) {
    const J = w.rig.J;
    if (!J || !J.mid || !J.hip) return { x: w.x, y: w.y, u: 34 * w.def.s };
    return { x: lerp(J.mid.x, J.hip.x, 0.2), y: lerp(J.mid.y, J.hip.y, 0.2), u: Math.max(20, lerp(J.mid.u, J.hip.u, 0.2) + RUNDOWN.sit * w.def.s) };
  },

  shadow(w, P) {
    const t = P.t, q = this.at(P, this.along(P, t), this.aside(P, t));
    w.x = q.x; w.y = q.y; w.z = 0;
    keepInRoom(w);
    // first it howls, standing behind him (its own howl, played faster); then it springs off
    if (t < P.t1) {
      w.state = 'howl'; w.t = t * 1.5;
      if (t >= RUNDOWN.howl && !P.howled) {
        P.howled = true;
        Sfx.play('ashHowl'); Sfx.play('packHowl'); Cam.shake(10, 0.5);
        FX.ring(w.x, w.y, 20, 520, PAIR.col, 0.8, 10); FX.ring(w.x, w.y, 10, 260, '#c8b4ff', 0.5, 6);
        shadeBurst(w.x, w.y, 14, 70, w.r);
      }
      return P.ang;
    }
    if (w.state !== 'pair') { w.state = 'pair'; w.t = 0; w.rig.squash(1.12); Sfx.play('pounce', w.def.s); FX.dust(w.x, w.y, 12, P.ang + Math.PI, { speed: 260, size: 11 }); FX.ring(w.x, w.y, 10, 120, PAIR.col, 0.35, 6); }
    // what's in its way is thrown aside
    if (t < P.t2) {
      const T = RUNDOWN.trample;
      for (const e of G.enemies) {
        if (e.dead || e.hidden || e.isBoss || P.hit.has(e) || dist(w, e) > w.r + e.r + 10) continue;
        P.hit.add(e);
        const side = Math.sign(-(e.x - w.x) * P.s + (e.y - w.y) * P.c) || 1;
        landBlow(true, e, w.dmg * T.mult * P.k, w, { ang: P.ang + side * Math.PI / 2, kb: T.kb, stagger: T.stagger, tier: T.tier });
        Sfx.play('bite');
      }
      if (Math.random() < 0.6) FX.dust(w.x - P.c * w.r, w.y - P.s * w.r, 1, P.ang + Math.PI, { speed: 200, size: 9 });
    }
    if (t > P.t2 && t < P.t2 + RUNDOWN.skid && Math.random() < 0.8) FX.dust(w.x + P.c * w.r * 0.5, w.y + P.s * w.r * 0.5, 1, P.ang, { speed: 150, size: 8 });
    return t > P.t2 ? P.ang + P.peel * 0.9 * smooth(clamp((t - P.t2) / RUNDOWN.skid, 0, 1)) : P.ang;
  },

  step(p, w, P, dt) {
    const R = RUNDOWN, t = P.t, seat = this.seat(w), back = seat.u;
    let x, y, z;
    if (t < R.flip[1]) {
      // a crouch, then a backflip up and over onto its back
      const j = clamp((t - R.flip[0]) / (R.flip[1] - R.flip[0]), 0, 1);
      x = lerp(P.o.x, seat.x, smooth(j)); y = lerp(P.o.y, seat.y, smooth(j)); z = j > 0 ? lerp(0, back, j) + Math.sin(Math.PI * j) * R.flipH : 0;
      if (j > 0 && !P.jumped) { P.jumped = true; Sfx.play('dash'); FX.dust(p.x, p.y, 8, null, { speed: 160, size: 8 }); }
    } else if (t < P.t2) {
      x = seat.x; y = seat.y; z = back;
      if (!P.landed) { P.landed = true; Sfx.play('thud', 0.7); Cam.shake(5, 0.15); shadeBurst(x, y, 8, 50, w.r); }
      // a cut to one side and then the other, everything beside the lane
      const n = t < P.t1 ? 0 : Math.min(P.cuts, Math.floor((t - P.t1) / P.ride * P.cuts + 0.35));
      while (P.cutN < n) this.cut(p, w, P, P.cutN++);
    } else if (t < P.t3) {
      // off its shoulders, high, the blade overhead, and down at the end
      const k = (t - P.t2) / R.air, q = this.at(P, P.L + R.vault * smooth(k));
      if (!P.off) P.off = { x: p.x - this.at(P, P.L).x, y: p.y - this.at(P, P.L).y };   // (from where he was on its back)
      x = q.x + P.off.x * (1 - k); y = q.y + P.off.y * (1 - k); z = lerp(back, 0, k * k) + Math.sin(Math.PI * k) * (R.apex - back * 0.5);
      if (!P.vaulted) { P.vaulted = true; Sfx.play('pounce', 1.2); w.rig.squash(0.8); FX.dust(w.x, w.y, 6, P.ang + Math.PI, { speed: 160, size: 8 }); }
    } else {
      const q = this.at(P, P.L + R.vault);
      x = q.x; y = q.y; z = 0;
      if (!P.fell) { P.fell = true; this.fall(p, w, P, q); }
    }
    // (he is moved by velocity, so his coat and legs see how fast he goes)
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt;
    p.z = z;
    p.dY = t > (R.flip[0] + R.flip[1]) / 2 && t < P.t2 + 0.1 ? 40 : 0;   // (drawn over the wolf while on it)
    p.thU = turnToward(p.thU, P.ang, 30 * dt);
  },

  cut(p, w, P, i) {
    const C = RUNDOWN.cut, side = i % 2 ? 1 : -1, a = P.ang + side * Math.PI / 2;
    P.cutAt = P.t; P.cutSide = side;
    p.atkAng = a;
    const S = side < 0 ? SLASHES.L1 || {} : SLASHES.L2 || {};
    FX.slash({ src: p, ang: a, z: 34, r: C.reach * 0.7, ...slashCols(), ...S, sweep: 0.06, life: 0.16 });
    Sfx.play('swing', i % 2);
    let any = false;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, f = dx * P.c + dy * P.s, sd = (-dx * P.s + dy * P.c) * side;
      if (f < -90 - e.r || f > 110 + e.r || sd < -40 - e.r || sd > C.reach + e.r) continue;
      if (p.strike(e, p.atkP * C.mult * p.skillP * P.k, { id: 'RUNDOWN', kb: C.kb, stagger: C.stagger, tier: C.tier }, true)) { any = true; FX.cut(e.x, e.y, 40, a + 0.4, 60, 3, { c: '#b49cff', dark: '#1a0c3a' }); }
    }
    if (any) feel(2);
  },

  fall(p, w, P, q) {
    const F = RUNDOWN.fall;
    p.atkAng = P.ang;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(q, e) > F.r + e.r) continue;
      p.strike(e, p.atkP * F.mult * p.skillP * P.k, { id: 'RUNDOWN', kb: F.kb, stagger: F.stagger, tier: F.tier }, true);
    }
    FX.ring(q.x, q.y, 20, F.r * 1.1, PAIR.col, 0.5, 14);
    FX.crack(q.x, q.y, F.r * 0.7);
    FX.dust(q.x, q.y, 18, null, { speed: 320, size: 12, life: 0.8, up: 120 });
    FX.bitBurst(q.x, q.y, 10, 22, { speed: 380, up: 320, cols: ['#e8dcff', '#8a6cff', '#2a1660'] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; FX.flame(q.x + Math.cos(a) * F.r * 0.6, q.y + Math.sin(a) * F.r * 0.6, { h: rand(30, 56), w: rand(8, 12), life: rand(0.35, 0.6) }); }
    Sfx.play('slam'); Sfx.play('slashHeavy'); Sfx.play('rdLand');
    Cam.shake(16, 0.45);
    feel(4);
  },
  // the backflip: one whole turn, head going back first
  roll(p, P) {
    const F = RUNDOWN.flip, j = clamp((P.t - F[0]) / (F[1] - F[0]), 0, 1);
    if (j <= 0 || j >= 1) return 0;
    const back = Math.abs(Math.cos(P.ang)) > 0.3 ? -Math.sign(Math.cos(P.ang)) : -1;
    return back * TAU * smooth(j);
  },
  end(p, w, P) {
    if (w.dead) return;
    w.state = 'recover'; w.t = 0; w.move = null; w.lungeAng = P.ang; w.z = 0;
  },

  pose(p, P, base) {
    const t = P.t, A = AP.GRAVE;
    const F = RUNDOWN.flip;
    if (t < F[0]) return mixPose(base, A.G, smooth(t / F[0]));
    if (t < F[1]) { const j = (t - F[0]) / (F[1] - F[0]); return j < 0.75 ? mixPose(A.G, PAIR_POSES.tuck, smooth(Math.min(1, j / 0.25))) : mixPose(PAIR_POSES.tuck, PAIR_POSES.ride, smooth((j - 0.75) / 0.25)); }
    if (t < P.t2) {
      if (P.cutAt === undefined) return clonePose(PAIR_POSES.ride);
      // each cut: snap to its gather, through the strike, held in the follow-through, then back toward riding
      const K = P.cutSide < 0 ? AP.L1 : AP.L2, q = t - P.cutAt;
      const p0 = q < 0.05 ? mixPose(K.S, K.F, smooth(q / 0.05)) : mixPose(K.F, PAIR_POSES.ride, smooth(clamp((q - 0.08) / 0.14, 0, 1)));
      return onBack(p0);
    }
    if (t < P.t3) {
      const k = (t - P.t2) / RUNDOWN.air;
      return k < 0.7 ? mixPose(PAIR_POSES.ride, A.A, smooth(Math.min(1, k / 0.3))) : mixPose(A.A, A.S, smooth((k - 0.7) / 0.3));
    }
    const k = (t - P.t3) / RUNDOWN.land;
    return k < 0.35 ? clonePose(A.S) : k < 0.7 ? mixPose(A.S, A.F, smooth((k - 0.35) / 0.35)) : mixPose(A.F, A.E || base, smooth((k - 0.7) / 0.3));
  },
};

// Bell Swing (Bell Warden): the Warden throws his bell out on its chain, the hunter catches hold of it, and the Warden
// swings him round twice in a wide ring, his blade out and the bell behind him, through everything in it; then he lets
// go, and the hunter comes down in a cut while the Warden hauls his bell back and rings it.
// r: the ring's radius (the chain's length); throw, swing, fly: how long each part takes; turns: how many times round.
const BELLSWING = { r: 175, throw: 0.45, catchAt: 0.34, swing: 1.3, turns: 2, fly: 0.46, flyD: 170, z: 28,
  hit: { mult: 1.3, reach: 78, every: 0.3, kb: 380, stagger: 5, tier: 2, bell: 1.6 }, land: { mult: 3.2, r: 130, kb: 420, stagger: 10, tier: 3 } };
PAIR_POSES.reach = pz({ st: stn(12, 0, -2, -1, [4, -5, 10], [-4, 5, 16]), crouch: 4, leanF: -0.1, twist: -0.3, hR: { f: 6, s: 22, u: 56 }, hL: { f: 18, s: -10, u: 112 }, bYaw: 1.8, bPitch: -0.2, k: 3 });
// flying round on the chain: the left hand toward the Warden, the blade out to the right, legs trailing
PAIR_POSES.fly = pz({ st: stn(11, -2, 4, 2, [-12, -4, 12], [-6, 5, 20]), crouch: 8, leanF: 0.35, leanS: 0.3, twist: 0.1, hR: { f: 12, s: 30, u: 58 }, hL: { f: 6, s: -30, u: 74 }, bYaw: 1.5, bPitch: 0.05, k: 3 });

PAIRS.bell = {
  name: 'Bell Swing', turn: 30,
  start(p, w, P) {
    const B = BELLSWING, a0 = P.ang;
    // he stands where the ring's middle is: toward the cursor, a chain's length off; never straight down the screen
    // from the hunter, where his body would hide the catch
    const a = Math.sin(a0) > 0.45 ? Math.atan2(0.45, Math.cos(a0) >= 0 ? 0.89 : -0.89) : a0;
    const C = { x: p.x + Math.cos(a) * B.r, y: p.y + Math.sin(a) * B.r, r: 40 };
    keepInRoom(C, B.r * 0.7);
    P.C = C; P.th0 = angTo(C, p); P.dir = -1;
    P.t1 = B.throw; P.t2 = P.t1 + B.swing; P.dur = P.t2 + B.fly;
    P.mm = { ...w.m }; P.last = new Map();
    pairBring(w, C.x, C.y, angTo(C, p));
    w.state = 'pair'; w.t = 0;
    Object.assign(w.m, { worn: false, clapper: false, hot: 1 });
    Sfx.play('bellGlint');
    p.thU = angTo(p, C);
  },
  // the ring: how far round he is at time t
  theta(P, t) {
    const u = clamp((t - P.t1) / BELLSWING.swing, 0, 1), f = (u < 0.3 ? u * u / 0.6 : 0.15 + (u - 0.3)) / 0.85;
    return P.th0 + P.dir * TAU * BELLSWING.turns * f;
  },
  onRing(P, th) { return { x: P.C.x + Math.cos(th) * BELLSWING.r, y: P.C.y + Math.sin(th) * BELLSWING.r }; },
  // where the bell is: thrown out to him, then in his hand, then hauled back
  bellAt(p, w, P) {
    const B = BELLSWING, t = P.t, J = w.rig.J, home = J ? { x: J.aL[2].x, y: J.aL[2].y, u: J.aL[2].u + 6 } : { x: w.x, y: w.y, u: 70 };
    const hand = p.rig.J ? hunterHandL(p.rig.J) : { x: p.x, y: p.y, u: p.z + 60 };
    if (t < B.catchAt) { const k = t / B.catchAt, e = k * k; return { x: lerp(home.x, hand.x, e), y: lerp(home.y, hand.y, e), u: lerp(home.u, hand.u, e) + Math.sin(Math.PI * k) * 40 }; }
    if (t < P.t2) return hand;
    const k = clamp((t - P.t2) / (B.fly * 0.6), 0, 1), e = smooth(k), from = P.letGo || hand;
    return { x: lerp(from.x, home.x, e), y: lerp(from.y, home.y, e), u: lerp(from.u, home.u, e) + Math.sin(Math.PI * k) * 30 };
  },

  shadow(w, P) {
    const t = P.t, p = G.player, q = this.bellAt(p, w, P);
    w.x = P.C.x; w.y = P.C.y;
    w.m.bell = q;
    // the bell trails behind him as he goes round, mouth back and down; thrown, it tumbles
    const tan = this.theta(P, t) + P.dir * Math.PI / 2;
    w.m.mouth = t < P.t1 ? { x: Math.cos(t * 14), y: Math.sin(t * 14), u: -0.6 } : t < P.t2 ? { x: -Math.cos(tan) * 0.8, y: -Math.sin(tan) * 0.8, u: -0.6 } : { x: 0, y: 0, u: -1 };
    w.m.taut = t > B_CATCH(P) && t < P.t2;
    if (t >= P.t2 + BELLSWING.fly * 0.6 && !P.rang) {
      P.rang = true;
      Object.assign(w.m, { worn: true });
      FX.ring(w.x, w.y, 30, 260, PAIR.col, 0.55, 10); FX.ring(w.x, w.y, 20, 180, '#e4d8ff', 0.4, 6);
      Sfx.play('bellToll', 1); Cam.shake(7, 0.3);
    }
    return angTo(w, p);
  },
  shadowPose(w, P) {
    const t = P.t;
    if (t < P.t1) {
      // the bell drawn back on his left arm, then flung out at him
      const k = t / P.t1;
      return k < 0.3 ? { crouch: 6, lean: -0.1, twist: -0.5, head: 0.05, hR: hnd(8, 22, -10), hL: hnd(-8, -24, 4), vy: -1.2, vp: 0.4, k: 2.5 }
        : { crouch: 8, lean: 0.35, twist: 0.4, head: -0.05, hR: hnd(14, 20, -12), hL: hnd(30, -6, 2), vy: 0.2, vp: 0.1, k: 3 };
    }
    if (t < P.t2) {
      // braced, both hands on the chain, leaning back against him as he goes round
      const sp = Math.sin(t * 20) * 0.03;
      return { crouch: 10, lean: -0.12 + sp, twist: 0.15, side: -0.12, head: 0.08, hR: hnd(32, 4, -2), hL: hnd(26, -4, -6), wy: 0, wp: 0, vy: 0, vp: 0.2, k: 2.4 };
    }
    // hauls it back in, then lets it ring
    const k = (t - P.t2) / BELLSWING.fly;
    return k < 0.6 ? { crouch: 7, lean: -0.3, twist: -0.3, head: 0.1, hR: hnd(4, 22, -4), hL: hnd(10, -18, 0), vy: 0.1, vp: 0.3, k: 3 } : { ...bellRest(w.rig, 2), crouch: 5, k: 1.5 };
  },

  step(p, w, P, dt) {
    const B = BELLSWING, t = P.t;
    let x = p.x, y = p.y, z = 0, face = angTo(p, P.C);
    if (t < P.t1) {
      // he jumps for it and catches hold
      const k = clamp((t - 0.2) / (P.t1 - 0.2), 0, 1);
      z = Math.sin(Math.PI * k) * 34;
      if (t >= B.catchAt && !P.caught) { P.caught = true; Sfx.play('bellBlock'); Cam.shake(5, 0.15); FX.bitBurst(x, y, 70, 10, { speed: 220, up: 200, cols: ['#e8dcff', '#8a6cff', '#2a1660'] }); }
    } else if (t < P.t2) {
      const th = this.theta(P, t), q = this.onRing(P, th);
      x = q.x; y = q.y; z = B.z + Math.sin(th * 2) * 8;
      face = th + P.dir * Math.PI / 2;
      this.sweep(p, w, P, th, q);
      // a wake round the ring
      if ((P.wakeT = (P.wakeT || 0) - dt) <= 0) { P.wakeT = 0.05; FX.bitBurst(q.x, q.y, z + 40, 3, { speed: 120, up: 60, cols: ['#e8dcff', '#8a6cff', '#2a1660'] }); FX.dust(q.x, q.y, 1, face + Math.PI, { speed: 120, size: 7 }); }
      if ((P.ringT = (P.ringT || 0) - dt) <= 0) { P.ringT = 0.22; FX.ring(P.C.x, P.C.y, B.r - 8, B.r + 30, PAIR.col, 0.22, 4); Sfx.play('swing', 3); }
    } else {
      // let go: flung along the way he was going, down into a cut
      if (!P.flung) { P.flung = true; const th = this.theta(P, P.t2); P.out = { x: p.x, y: p.y, a: th + P.dir * Math.PI / 2, z: p.z }; P.letGo = p.rig.J ? hunterHandL(p.rig.J) : null; Sfx.play('dash'); Sfx.play('bsFling'); }
      const k = clamp((t - P.t2) / (B.fly * 0.55), 0, 1), o = P.out, d = B.flyD * (1 - (1 - k) * (1 - k));
      x = o.x + Math.cos(o.a) * d; y = o.y + Math.sin(o.a) * d; z = lerp(o.z, 0, k) + Math.sin(Math.PI * k) * 26;
      face = o.a;
      if (k >= 1 && !P.landed) { P.landed = true; this.land(p, w, P); }
    }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = z;
    p.thU = turnToward(p.thU, face, 40 * dt); p.atkAng = p.thU;
    // he is drawn over the bell in his hand (drawn with the Warden), unless the Warden's body is really in front of him
    p.dY = t > B.catchAt * 0.6 && t < P.t2 + B.fly * 0.6 && Math.abs(x - w.x) > 70 ? Math.max(0, w.y - y) + 30 : 0;
  },
  // everything the ring passes over, as he comes round to it: his blade, and the bell behind him
  sweep(p, w, P, th, q) {
    const H = BELLSWING.hit;
    let any = false;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      if (dist(q, e) > H.reach + e.r || G.simTime - (P.last.get(e) || -9) < H.every) continue;
      P.last.set(e, G.simTime);
      const out = angTo(P.C, e);
      if (p.strike(e, p.atkP * H.mult * p.skillP * P.k, { id: 'BELLSWING', kb: H.kb, stagger: H.stagger, tier: H.tier }, true)) any = true;
      landBlow(true, e, w.dmg * H.bell * P.k, w, { ang: out, kb: H.kb, stagger: H.stagger, tier: H.tier });
      FX.cut(e.x, e.y, 40, th + 0.3, 70, 3, { c: '#b49cff', dark: '#1a0c3a' });
      Sfx.play('bellMace', 0);
    }
    if (any) { feel(2); FX.slash({ src: p, ang: p.thU + P.dir * -0.6, z: 30, r: 110, ...slashCols(), a0: -1.2 * P.dir, a1: 1.2 * P.dir, tilt: 0.1, w: 34, big: true, sweep: 0.05, life: 0.16 }); }
  },
  land(p, w, P) {
    const L = BELLSWING.land;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(p, e) > L.r + e.r) continue;
      p.strike(e, p.atkP * L.mult * p.skillP * P.k, { id: 'BELLSWING', kb: L.kb, stagger: L.stagger, tier: L.tier }, true);
    }
    FX.slash({ src: p, ang: p.thU, z: 30, ...slashCols(), ...(SLASHES.L5 || {}), r: 120, big: true, sweep: 0.05, life: 0.22 });
    FX.dust(p.x, p.y, 14, null, { speed: 260, size: 10, life: 0.6 });
    FX.crack(p.x, p.y, 60);
    Sfx.play('slashHeavy'); Cam.shake(9, 0.3); feel(3);
  },
  end(p, w, P) {
    if (w.dead) return;
    const keep = P.mm;
    w.m.worn = keep.worn; w.m.clapper = keep.clapper; w.m.taut = false; delete w.m.bell; delete w.m.mouth;
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const t = P.t, B = BELLSWING;
    if (t < 0.2) return mixPose(base, PAIR_POSES.reach, smooth(t / 0.2) * 0.5);
    if (t < P.t1) return mixPose(PAIR_POSES.reach, PAIR_POSES.fly, smooth(clamp((t - B.catchAt) / (P.t1 - B.catchAt), 0, 1)));
    if (t < P.t2) return clonePose(PAIR_POSES.fly);
    const k = (t - P.t2) / B.fly, L = AP.L5;
    return k < 0.45 ? mixPose(PAIR_POSES.fly, L.G, smooth(k / 0.45)) : k < 0.62 ? mixPose(L.G, L.S, smooth((k - 0.45) / 0.17)) : mixPose(L.S, L.F, smooth((k - 0.62) / 0.38));
  },
};
const B_CATCH = P => BELLSWING.catchAt;

// Cocoon Cut (Matron Silk): she throws her threads over the enemy he points at and wraps it, bottom up, then hauls it up
// into the air on a line; he runs in under it and opens it with one rising cut; what falls out lies stunned.
// On a boss she can only bind its legs: no lift, but the cut still lands and staggers it.
// reach: how far from him it can pick an enemy; shoot, wrap, lift: when her threads land, it is wrapped, it is up;
// cut: when his blade goes through; lift: how high it hangs; stun: how long what falls out stays down.
const COCOON = { reach: 460, side: 115, shoot: 0.3, wrapped: 0.9, up: 1.25, go: 0.92, cut: 1.34, dur: 1.85, lift: 92, stun: 2.4, pin: 2.2,
  bind: { mult: 2 }, hit: { mult: 7, kb: 120, stagger: 26, tier: 3 }, burst: { mult: 2.5, r: 150, kb: 360, stagger: 8, tier: 3 } };
const SILK_COLS = ['#ffffff', '#e6dcec', '#b8a8c8', '#8a6cff'];
const SILK_RAMP = ['#2a2034', '#4e4458', '#7c7088', '#ab9fb2', '#d6cad4', '#f6eeee'].map(c => packRGB(parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)));

// The threads and the cocoon, drawn in the room over the enemy inside it
class PairCocoon {
  constructor(e, w, P) { Object.assign(this, { e, w, P, x: e.x, y: e.y, z: 0, dY: 3, r: e.r, spr: {}, thing: true, team: 'ally', ang: 0, lit: {}, gone: false, open: -1, seed: Math.floor(rand(999)) }); }
  get rig() { return this; }
  update(dt) {
    const e = this.e;
    if (this.open >= 0) { this.open += dt; if (this.open > 0.7) this.gone = true; return; }
    if (e.dead && !this.P.cutDone) { this.burst(); return; }
    this.x = e.x; this.y = e.y; this.z = e.z || 0;
    if (this.P.pinned) { if (!e.pairPin) this.burst(); return; }
    if (G.player.pairOn !== this.P) this.burst();
  }
  burst() { if (this.open < 0) { this.open = 0; this.oz = this.z; } }
  // how much of it is wrapped (0 to 1) and, on a boss, the most it gets
  wrap() { const P = this.P, t = P.t; return clamp((t - COCOON.shoot) / (COCOON.wrapped - COCOON.shoot), 0, 1) * (P.boss ? 0.42 : 1); }
  draw(ctx) {
    const P = this.P, t = P.t, L = PixLayer.begin(ctx), e = this.e, S = ART_S;
    const out = packRGB(36, 24, 48), sh = packRGB(140, 122, 160), mid = packRGB(208, 198, 222), pale = packRGB(246, 240, 252), glow = packRGB(178, 156, 255);
    const thread = packRGB(232, 222, 246, 200), threadDim = packRGB(200, 186, 230, 140);
    const rx = Math.max(6, Math.round(this.r * (P.boss ? 1.05 : 1.05) * S)), ry = Math.round(rx * (P.boss ? 1.1 : 1.45)) + 2;
    const H = ry / S, cx = Math.round(scrX(this.x, this.y) * S);
    const at = (x, y, u) => [Math.round(scrX(x, y) * S), Math.round(scrY(x, y, u) * S)];
    if (this.open < 0) {
      // her threads, from the tips of her front legs: thrown, wrapping, then over a point high above it and down to it
      const J = this.w.rig && this.w.rig.J, wr = this.wrap();
      const top = this.z + H * 2 * (P.boss ? 0.9 : 1), high = { x: this.x, y: this.y, u: this.z + 260 };
      if (J && !this.w.dead && G.player.pairOn === P) for (const leg of ['l0', 'l4']) {
        const f = J[leg] && J[leg][2];
        if (!f) continue;
        const a = at(f.x, f.y, f.u);
        if (t < COCOON.shoot) { const k = t / COCOON.shoot, b = at(lerp(f.x, this.x, k), lerp(f.y, this.y, k), lerp(f.u, this.z + H, k) + Math.sin(Math.PI * k) * 40); L.line(a[0], a[1], b[0], b[1], thread); }
        else if (t < COCOON.wrapped || P.boss) { const b = at(this.x, this.y, this.z + H * (0.3 + wr * 0.9) + Math.sin(t * 30 + (leg === 'l0' ? 0 : 2)) * 6); L.line(a[0], a[1], b[0], b[1], thread); }
        else { const b = at(high.x, high.y, high.u); L.line(a[0], a[1], b[0], b[1], threadDim); }
      }
      if (!P.boss && t >= COCOON.wrapped) { const a = at(high.x, high.y, high.u), b = at(this.x, this.y, top); L.line(a[0], a[1], b[0], b[1], thread); for (let y = a[1] - 200; y < a[1]; y++) L.dot(a[0], y, threadDim); }
      // the cocoon: filled from the bottom up, solid low down and loose strands near the top of the wrapping
      if (wr > 0) {
        const cy = Math.round(scrY(this.x, this.y, this.z + H) * S);
        for (let dy = -ry; dy <= ry; dy++) {
          const hf = (ry - dy) / (2 * ry);   // 0 at the bottom, 1 at the top
          if (hf > wr) continue;
          const dens = clamp((wr - hf) * 4, 0.3, 1), hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
          for (let dx = -hw; dx <= hw; dx++) {
            // wound round it both ways, crossing; lit from up and to the left
            const b1 = ((dy + Math.floor(dx * 0.7) + this.seed) % 5 + 5) % 5, b2 = ((dy - Math.floor(dx * 0.45) + this.seed * 3) % 7 + 7) % 7, n = ((dx * 73 + dy * 151 + this.seed) % 97 + 97) % 97 / 97;
            const band = b1 === 0 || b2 === 0;
            if (n > dens && !band) continue;
            const edge = Math.abs(dx) >= hw || dy === -ry || dy === ry;
            const lit = -dx / (hw + 1) * 0.55 - dy / ry * 0.45 + (b1 === 1 || b2 === 1 ? 0.25 : 0), i = clamp(Math.round(2.6 + lit * 2.4) - (band ? 1 : 0), 1, 5);
            L.dot(cx + dx, cy + dy, edge ? SILK_RAMP[0] : SILK_RAMP[i]);
          }
        }
        // the knot its line is tied to
        if (!P.boss && t >= COCOON.wrapped) { L.row(cx - 1, cy - ry - 1, 3, SILK_RAMP[0]); L.dot(cx, cy - ry - 2, SILK_RAMP[4]); L.dot(cx, cy - ry - 1, SILK_RAMP[5]); }
        // the light of her silk while it is still wet
        if (t < COCOON.up) for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; L.dot(cx + Math.round(Math.sin(q * TAU) * rx * 0.8), cy + Math.round((0.5 - q) * ry * 2 * wr), glow); }
      }
    } else {
      // cut open: the two halves part along his cut and drop, fading
      const k = this.open / 0.7, cz = this.oz - 260 * this.open * this.open, cy0 = scrY(this.x, this.y, Math.max(0, cz) + H) * S, sp = 6 + k * 26;
      for (let dy = -ry; dy <= ry; dy++) {
        const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)));
        for (let dx = -hw; dx <= hw; dx++) {
          if (((dx * 31 + dy * 17 + this.seed) % 7 + 7) % 7 < k * 7) continue;   // tearing away
          const side = dy + dx * 0.9 > 0 ? 1 : -1, ox = side * sp, oy = side > 0 ? k * 10 : -k * 18 + k * k * 30;
          const edge = Math.abs(dx) >= hw || Math.abs(dy + dx * 0.9) < 1;
          L.dot(Math.round(cx + dx + ox), Math.round(cy0 + dy + oy), edge ? SILK_RAMP[0] : SILK_RAMP[(dx + dy) % 3 === 0 ? 2 : dx < 0 ? 4 : 3]);
        }
      }
    }
    L.end();
  }
}

PAIRS.matron = {
  name: 'Cocoon Cut', turn: 9,
  // the enemy nearest where he points, in reach; a boss only if there is nothing else
  // (a boss first: on a boss it is a bind that stops whatever it was doing)
  pick(p) { return pairPick(p, COCOON.reach, true); },
  can(p) { return !!this.pick(p); },
  start(p, w, P) {
    const C = COCOON, e = P.e = this.pick(p), a = angTo(p, e);
    P.boss = !!e.isBoss || !(e instanceof Wolf);
    P.dur = C.dur; P.from = { x: p.x, y: p.y };
    // she comes up on one side of it, the side up the screen, facing it
    const n = Math.sin(a + Math.PI / 2) < 0 ? a + Math.PI / 2 : a - Math.PI / 2;
    const q = { x: e.x + Math.cos(n) * (C.side + e.r), y: e.y + Math.sin(n) * (C.side + e.r), r: 40 };
    keepInRoom(q, 40);
    pairBring(w, q.x, q.y, angTo(q, e));
    w.state = 'pair'; w.t = 0;
    // where he cuts from: just short of it, on his side
    const d = Math.max(0, dist(p, e) - e.r - 34);
    P.to = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d };
    P.cocoon = new PairCocoon(e, w, P);
    G.room.things.push(P.cocoon);
    if (!P.boss) { e.releaseToken && e.releaseToken(); e.pairHeld = { open: false, step: (m, dt) => this.hold(m, P, dt) }; e.state = 'stagger'; e.t = 0; e.react = 99; e.move = null; }
    Sfx.play('matNet'); Sfx.play('matHiss');
    p.thU = a;
  },
  // the enemy in it: still, then lifted
  hold(e, P, dt) {
    const C = COCOON, t = P.t;
    if (P.cutDone || G.player.pairOn !== P) { this.release(e, P); return; }
    if (t > C.wrapped && !e.hidden) { e.hidden = true; FX.bitBurst(e.x, e.y, 30, 10, { speed: 140, up: 120, cols: SILK_COLS }); Sfx.play('matRustle'); }
    const k = clamp((t - C.wrapped) / (C.up - C.wrapped), 0, 1);
    e.z = C.lift * (1 - (1 - k) * (1 - k)) + (k >= 1 ? Math.sin(t * 9) * 3 : 0);
    e.vz = 0;
    if (k > 0 && k < 1 && Math.random() < dt * 20) FX.bitBurst(e.x, e.y, e.z, 1, { speed: 60, up: -40, cols: SILK_COLS });
  },
  release(e, P) {
    e.pairHeld = null; e.hidden = false;
    if (e.dead) return;
    e.state = 'air'; e.t = 0; e.vz = 40; e.kx = e.ky = 0; e.tumble = 0; e.rollSide = 1;
    if (!e.z) e.land();
  },

  shadow(w, P) {
    const e = P.e;
    if (P.t >= COCOON.shoot && P.t < COCOON.wrapped && !P.bound) {
      P.bound = true;
      const H = e.pairHeld;
      if (H) H.open = true;
      landBlow(true, e, w.dmg * COCOON.bind.mult * P.k, w, { ang: angTo(w, e), kb: 0, stagger: P.boss ? 6 : 0, tier: 1 });
      if (H && e.pairHeld) { H.open = false; e.state = 'stagger'; e.react = 99; }
      // a boss is bound where it stands: what it was doing is cut off (not a mechanic or anything staged)
      if (P.boss && pairPin(e, COCOON.pin)) { P.pinned = true; FX.ring(e.x, e.y, 20, 120, '#e8dcff', 0.4, 6); Sfx.play('matNet'); }
      Sfx.play('webCut', 1);
    }
    return angTo(w, e);
  },
  shadowPose(w, P) {
    const t = P.t, C = COCOON, n = t * 22;
    if (t < C.shoot) return t < C.shoot * 0.55 ? { tip: 0.34, fwd: -9, crouch: -1, jaw: 0.6, palp: 1, abd: 0.9, a: 1, hold: { 0: [42, 30, 40], 4: [42, -30, 40] }, k: 2 }
      : { tip: 0, fwd: 14, crouch: 5, jaw: 1, a: 1, abd: 0.5, hold: { 0: [80, 34, 20], 4: [80, -34, 20] }, k: 4.4 };
    if (t < C.wrapped) return { tip: 0.1, fwd: 8, crouch: 3, jaw: 0.5, palp: 1, a: 1, abd: 0.6, hold: { 0: [70, 26 + Math.sin(n) * 10, 30 + Math.cos(n) * 14], 4: [70, -26 + Math.sin(n + 2) * 10, 30 + Math.cos(n + 2) * 14] }, k: 3 };
    if (t < C.cut) return P.boss ? { tip: 0.2, fwd: -4, crouch: 4, jaw: 0.4, a: 1, abd: 0.4, hold: { 0: [50, 30, 30], 4: [50, -30, 30] }, k: 2.4 }
      : { tip: 0.48, fwd: -13, crouch: -3, jaw: 0.4, palp: 1, a: 1, abd: -0.2, hold: { 0: [26, 34, 66], 4: [26, -34, 66] }, k: 2.2 };
    return { tip: 0.3 * Math.max(0, 1 - (t - C.cut) * 3), fwd: 0, crouch: 2, jaw: t - C.cut < 0.3 ? 1 : 0.3, palp: 0.5, a: 0.5, k: 1.4 };
  },

  step(p, w, P, dt) {
    const C = COCOON, t = P.t, e = P.e;
    let x = p.x, y = p.y, z = 0;
    const tg = { x: P.cocoon.x, y: P.cocoon.y }, face = angTo(p, tg);
    if (t >= C.go && t < C.cut) {
      // in, low and fast
      const k = smooth(clamp((t - C.go) / (C.cut - C.go - 0.08), 0, 1));
      x = lerp(P.from.x, P.to.x, k); y = lerp(P.from.y, P.to.y, k);
      if (k < 1 && Math.random() < dt * 40) FX.dust(x, y, 1, face + Math.PI, { speed: 160, size: 7 });
    } else if (t >= C.cut) {
      if (!P.cutDone) this.cut(p, w, P);
      const k = clamp((t - C.cut) / 0.42, 0, 1);
      x = P.to.x; y = P.to.y; z = Math.sin(Math.PI * k) * (P.boss ? 20 : 46);
      if (k >= 1 && !P.landed) { P.landed = true; FX.dust(x, y, 6, null, { speed: 140, size: 8 }); Sfx.play('thud', 0.6); }
    }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = z;
    p.thU = turnToward(p.thU, face, 30 * dt); p.atkAng = p.thU;
  },
  cut(p, w, P) {
    const C = COCOON, e = P.e, c = P.cocoon;
    P.cutDone = true;
    const ang = angTo(p, c), z = (e.z || 0) + e.r;
    if (!P.boss) { e.pairHeld.open = true; this.release(e, P); e.pairStun = C.stun; }
    if (!e.dead) p.strike(e, p.atkP * C.hit.mult * p.skillP * P.k, { id: 'COCOON', kb: C.hit.kb, stagger: C.hit.stagger, tier: C.hit.tier }, true);
    for (const o of G.enemies) {
      if (o === e || o.dead || o.hidden || ['corpse', 'dying', 'intro'].includes(o.state) || dist(c, o) > C.burst.r + o.r) continue;
      p.strike(o, p.atkP * C.burst.mult * p.skillP * P.k, { id: 'COCOON', kb: C.burst.kb, stagger: C.burst.stagger, tier: C.burst.tier }, true);
    }
    if (!P.pinned) c.burst();
    FX.slash({ src: p, ang, z: 30, ...slashCols(), ...SLASHES.RISING, r: 130, sweep: 0.05, life: 0.26 });
    FX.cut(c.x, c.y, z, -1.15, 120, 5, { c: '#e8dcff', dark: '#1a0c3a', life: 0.24 });
    FX.bitBurst(c.x, c.y, z, 34, { speed: 320, up: 280, life: 0.9, cols: SILK_COLS });
    FX.ring(c.x, c.y, 20, C.burst.r, PAIR.col, 0.4, 7);
    Sfx.play('webCut', 2); Sfx.play('slashHeavy'); Sfx.play('ccRip'); Cam.shake(9, 0.3); feel(3);
  },
  end(p, w, P) {
    const e = P.e;
    if (e.pairHeld) this.release(e, P);
    if (P.cocoon && !P.pinned) P.cocoon.burst();
    if (w.dead) return;
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const t = P.t, C = COCOON, A = AP.RISING;
    if (t < C.go) return mixPose(base, A.G, smooth(clamp(t / C.go, 0, 1)) * 0.6);
    if (t < C.cut) return mixPose(base, A.G, 0.6 + 0.4 * smooth((t - C.go) / (C.cut - C.go)));
    const k = (t - C.cut) / (C.dur - C.cut);
    return k < 0.12 ? mixPose(A.G, A.S, smooth(k / 0.12)) : k < 0.5 ? mixPose(A.S, A.F, smooth((k - 0.12) / 0.38)) : mixPose(A.F, A.E, smooth((k - 0.5) / 0.5));
  },
};

// Crossed Oath (Vael): back to back, both in a draw. Then they go at once, each out in an arc to his own side and in,
// and their paths cross on the enemy; they come to a stop beyond it, apart, their backs to it, and sheathe together,
// and the cross they cut opens on it then.
// reach: how far it can pick an enemy (else a spot ahead); draw: when they go; dash: how long the run takes;
// out: how wide the arcs swing; past: how far they run on beyond it; sheathe, open: when the blades go home and the cross opens.
// storm: after they pass through, a maelstrom of shadow blades spins where they crossed, cutting everything in it
// over and over (a cut every tick), pulling small foes in; when it dies down they sheathe and the cross opens.
const CROSSOATH = { reach: 420, ahead: 260, least: 110, set: 0.12, glint: 0.48, draw: 0.72, dash: 0.32, out: 0.55, past: 150, sheathe: 1.76, open: 1.84, dur: 2.3,
  pass: { mult: 1.6, r: 56, kb: 120, stagger: 4, tier: 2 }, cross: { mult: 6, r: 95, kb: 160, stagger: 24, tier: 4, vael: 3 },
  storm: { dur: 0.72, tick: 0.072, r: 125, mult: 0.5, vael: 0.35, kb: 0, stagger: 2, tier: 1, pull: 90, blades: 11 } };

// The maelstrom: blades whirl round where the two runs crossed, at many heights, each leaving a short smear.
class PairStorm {
  constructor(P, x, y, o) { Object.assign(this, { P, x, y, z: 0, o, t: 0, tick: 0, dead: false, light: [140, 100, 255] }); this.seed = Math.random() * 6.28; }
  get k() { const o = this.o; return Math.min(1, this.t / 0.1) * (this.t > o.dur - 0.15 ? Math.max(0, (o.dur - this.t) / 0.15) : 1); }
  update(dt) {
    const o = this.o, p = G.player, P = this.P, w = P.w;
    this.t += dt;
    if (this.t > o.dur || !p.pairOn) { this.dead = true; return; }
    for (const e of G.enemies) {
      if (e.dead || e.hidden || e.isBoss || e.boss || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      const d = dist(this, e);
      if (d < o.r * 1.5 && d > 12) { const a = angTo(e, this), m = Math.min(d - 12, o.pull * dt); e.x += Math.cos(a) * m; e.y += Math.sin(a) * m; }
    }
    if ((this.tick -= dt) > 0) return;
    this.tick = o.tick;
    let any = false;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(this, e) > o.r + e.r) continue;
      any = true;
      const a = rand(0, Math.PI * 2);
      p.strike(e, p.atkP * o.mult * p.skillP * P.k, { id: 'OATH', kb: o.kb, stagger: o.stagger, tier: o.tier, ang: a }, true);
      if (!w.dead) landBlow(true, e, w.dmg * o.vael * P.k, w, { ang: a + 1.6, kb: o.kb, stagger: o.stagger, tier: o.tier });
      FX.cut(e.x + rand(-10, 10), e.y + rand(-6, 6), rand(30, 60), a, rand(70, 110), 3, { c: Math.random() < 0.5 ? '#e4d8ff' : '#b49cff', dark: '#05030f', life: 0.16 });
    }
    // the storm cuts the air even with nothing in it
    const a = rand(0, Math.PI * 2), r = rand(0, o.r * 0.7);
    FX.cut(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, rand(20, 70), a + rand(-1, 1), rand(90, 150), 3, { c: '#d8ccff', dark: '#05030f', life: 0.14 });
    if (Math.random() < 0.5) shadeBurst(this.x + rand(-1, 1) * o.r * 0.6, this.y + rand(-1, 1) * o.r * 0.4, 2, 24, 10);
    Sfx.play('coStorm', any ? 1 : 0);
    if (any) feel(1);
  }
  draw(ctx) {
    const o = this.o, k = this.k, L = PixLayer.begin(ctx), ramp = SHADE_RAY, tk = Math.floor(this.t * 30);
    // a dark swirl on the floor under it
    for (let q = 0; q < Math.PI * 2; q += 0.05) for (let j = 0; j < 3; j++) {
      const rr = o.r * (0.35 + 0.3 * j) * k, aa = q + this.t * (6 - j) + j;
      if (hash2(Math.floor(q * 40), j + tk, 3) < 0.55) continue;
      const [X, Y] = thScr(this.x + Math.cos(aa) * rr, this.y + Math.sin(aa) * rr, 1);
      L.dot(Math.round(X), Math.round(Y), ramp[1 + j]);
    }
    // the blades: each a short curved edge on its own circle and height, half going each way, fastest near the middle
    for (let i = 0; i < o.blades; i++) {
      const h = hash2(i, 7, 9), rr = o.r * (0.3 + 0.7 * h) * k, dir = i % 2 ? 1 : -1, sp = (15 - 7 * h) * dir;
      const a0 = this.seed + i * 2.4 + this.t * sp, u0 = 14 + 70 * hash2(i, 3, 11) + 10 * Math.sin(this.t * 9 + i), arc = 0.55 + 0.4 * (1 - h);
      for (let q = 0; q <= 1; q += 0.04) {
        const aa = a0 - dir * arc * q, x = this.x + Math.cos(aa) * rr, y = this.y + Math.sin(aa) * rr, [X, Y] = thScr(x, y, u0 + 6 * q);
        const w = (q < 0.25 ? 2.4 : 2.4 * (1 - (q - 0.25) / 0.75)) * k + 0.4, tail = q > 0.25;
        for (let dy = -Math.ceil(w); dy <= w; dy++) for (let dx = -Math.ceil(w); dx <= w; dx++) {
          const d = Math.hypot(dx, dy) / (w + 0.01);
          if (d > 1 || (tail && hash2(Math.floor(X + dx), Math.floor(Y + dy) + tk, 5) < q * 0.6)) continue;
          L.dot(Math.round(X + dx), Math.round(Y + dy), ramp[q < 0.08 ? 6 : d > 0.7 ? 2 : q < 0.3 ? 5 : 3 + (q < 0.6 ? 1 : 0)]);
        }
      }
    }
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const [X, Y] = thScr(this.x, this.y, 40);
    glow(ctx, X / ART_S, Y / ART_S, o.r * 1.4, '#7c5cff', 0.3 * k);
    ctx.restore();
  }
}

PAIRS.vael = {
  name: 'Crossed Oath', turn: 30,
  start(p, w, P) {
    const O = CROSSOATH, e = P.e = pairPick(p, O.reach);
    P.T = e ? { x: e.x, y: e.y } : { x: p.x + Math.cos(P.ang) * O.ahead, y: p.y + Math.sin(P.ang) * O.ahead };
    if (!e) keepInRoom(P.T, 40);
    const f = angTo(p, P.T), D = Math.max(O.least, dist(p, P.T)), sd = Math.sin(f + Math.PI / 2) > 0 ? 1 : -1;
    // his side is the one down the screen, nearer the eye, so Vael's big body never stands in front of him
    const pa = f + sd * Math.PI / 2, S = { x: P.T.x - Math.cos(f) * D, y: P.T.y - Math.sin(f) * D };
    P.f = f; P.pa = pa; P.dur = O.dur; P.hits = new Set(); P.vhits = new Set();
    const way = (side, back) => {
      const s0 = { x: S.x + Math.cos(pa) * side * back, y: S.y + Math.sin(pa) * side * back };
      const Q = { x: S.x + Math.cos(pa) * side * D * O.out + Math.cos(f) * D * 0.3, y: S.y + Math.sin(pa) * side * D * O.out + Math.sin(f) * D * 0.3 };
      const out = angTo(Q, P.T), E = { x: P.T.x + Math.cos(out) * O.past, y: P.T.y + Math.sin(out) * O.past, r: 30 };
      keepInRoom(E, 30);
      const L1 = dist(s0, Q) * 0.5 + dist(Q, P.T) * 0.5 + dist(s0, P.T) * 0.5, L2 = dist(P.T, E);
      return { s0, Q, E, T: P.T, out, k1: L1 / (L1 + L2), face0: angTo(s0, Q) };
    };
    P.me = way(1, 20); P.him = way(-1, 62);
    pairBring(w, P.him.s0.x, P.him.s0.y, P.him.face0);
    w.state = 'pair'; w.t = 0;
    Object.assign(w.m, { sheath: true, halo: 1, hot: 1 });
    P.mm = { ...w.m };
    Sfx.play('vaelSheathe');
    p.thU = angTo(p, P.me.Q);
    P.from = { x: p.x, y: p.y };
  },
  // a point along one of their runs: in along the arc to the enemy, then straight on beyond it
  at(R, u) {
    if (u <= R.k1) { const k = u / R.k1, a = (1 - k) * (1 - k), b = 2 * (1 - k) * k, c = k * k, T = R.T;
      return { x: a * R.s0.x + b * R.Q.x + c * T.x, y: a * R.s0.y + b * R.Q.y + c * T.y, a: Math.atan2((1 - k) * (R.Q.y - R.s0.y) + k * (T.y - R.Q.y), (1 - k) * (R.Q.x - R.s0.x) + k * (T.x - R.Q.x)) }; }
    const k = (u - R.k1) / (1 - R.k1), T = R.T;
    return { x: lerp(T.x, R.E.x, k), y: lerp(T.y, R.E.y, k), a: R.out };
  },
  // how far along the run they are: slow off the mark, fastest through it, slowing to a stop
  u(t) { const k = clamp((t - CROSSOATH.draw) / CROSSOATH.dash, 0, 1), j = 1 - k; return k < 0.5 ? 1.8 * k * k + 0.1 * k : 1 - 1.8 * j * j - 0.1 * j; },
  run(P, R) { return this.at(R, this.u(P.t)); },
  // anything his run, or Vael's, passes through
  pass(P, q, who) {
    const O = CROSSOATH.pass, p = G.player, w = P.w, set = who === p ? P.hits : P.vhits;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || set.has(e) || ['corpse', 'dying', 'intro'].includes(e.state) || dist(q, e) > O.r + e.r) continue;
      set.add(e);
      if (who === p) p.strike(e, p.atkP * O.mult * p.skillP * P.k, { id: 'OATH', kb: O.kb, stagger: O.stagger, tier: O.tier }, true);
      else landBlow(true, e, w.dmg * O.mult * P.k, w, { ang: q.a, kb: O.kb, stagger: O.stagger, tier: O.tier });
      FX.cut(e.x, e.y, 46, q.a, 70, 3, { c: who === p ? '#e4d8ff' : '#b49cff', dark: '#05030f', life: 0.2 });
      Sfx.play('slash', 1);
    }
  },

  shadow(w, P, dt) {
    const t = P.t, O = CROSSOATH, R = P.him;
    if (t < O.draw) { w.x = R.s0.x; w.y = R.s0.y; return R.face0 + Math.PI * 0.08 * Math.sin(t * 3); }
    const q = this.run(P, R);
    if (t < O.draw + O.dash) {
      if (!P.vGone) { P.vGone = true; P.vFrom = { x: w.x, y: w.y }; }
      w.x = q.x; w.y = q.y;
      this.pass(P, q, w);
      if ((P.vTrail = (P.vTrail || 0) - dt) <= 0) { P.vTrail = 0.03; shadeBurst(q.x, q.y, 2, 20, 10); }
      return q.a;
    }
    if (!P.vDone) { P.vDone = true; w.x = R.E.x; w.y = R.E.y; FX.dust(w.x, w.y, 8, R.out + Math.PI, { speed: 200, size: 9 }); }
    if (!P.storm) { P.storm = new PairStorm(P, P.T.x, P.T.y, O.storm); G.projectiles.push(P.storm); FX.ring(P.T.x, P.T.y, 10, O.storm.r, PAIR.col, 0.3, 6); Cam.shake(4, 0.2); }
    if (t >= O.sheathe && !P.vSheathed) { P.vSheathed = true; w.m.sheath = true; }
    return R.out;
  },
  shadowPose(w, P) {
    const t = P.t, O = CROSSOATH, G_ = VP.draw.G, S1 = VP.draw.S[1][1];
    if (t < O.draw) { const n = Math.sin(t * 40) * (t > O.glint ? 0.02 : 0); return { ...G_, lean: G_.lean + n, k: t < O.set + 0.1 ? 2 : 1.4 }; }
    if (t < O.draw + O.dash) return { ...S1, k: 6 };
    if (t < O.sheathe) return { ...S1, crouch: S1.crouch + 2, k: 2 };
    // the blade goes home
    const k = clamp((t - O.sheathe) / 0.12, 0, 1);
    return k < 1 ? { ...G_, crouch: 12, lean: 0.4, k: 7 } : { ...G_, crouch: 6, lean: 0.2, head: 0.1, k: 1.3 };
  },

  step(p, w, P, dt) {
    const t = P.t, O = CROSSOATH, R = P.me;
    let x = p.x, y = p.y, face = R.face0;
    if (t < O.draw) {
      if (t >= O.glint && !P.glint) { P.glint = true; Sfx.play('vaelGlint'); FX.ring(p.x, p.y, 10, 90, PAIR.col, 0.35, 5); FX.ring(w.x, w.y, 10, 110, '#e4d8ff', 0.35, 4); }
    } else if (t < O.draw + O.dash) {
      if (!P.went) { P.went = true; Sfx.play('vaelDash'); Sfx.play('dash'); }
      const q = this.run(P, R);
      x = q.x; y = q.y; face = q.a;
      this.pass(P, q, p);
      // the two of them through it at once
      if (!P.met && this.u(t) >= R.k1) { P.met = true; FX.burst(P.T.x, P.T.y, 14, '#e4d8ff', { z: 50, speed: 260 }); Cam.shake(5, 0.15); feel(2); }
      if (Math.random() < dt * 50) FX.dust(x, y, 1, face + Math.PI, { speed: 150, size: 7 });
    } else {
      x = R.E.x; y = R.E.y; face = R.out;
      if (!P.stopped) { P.stopped = true; FX.dust(x, y, 8, face + Math.PI, { speed: 200, size: 9 }); }
      if (t >= O.sheathe && !P.sheathed) { P.sheathed = true; Sfx.play('vaelSheathe'); }
      if (t >= O.open && !P.opened) this.open(p, w, P);
    }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = 0;
    p.thU = t < O.draw ? turnToward(p.thU, face, 20 * dt) : face; p.atkAng = p.thU;
  },
  // the cross opens on it
  open(p, w, P) {
    const C = CROSSOATH.cross, T = P.T;
    P.opened = true;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(T, e) > C.r + e.r) continue;
      p.strike(e, p.atkP * C.mult * p.skillP * P.k, { id: 'OATH', kb: C.kb, stagger: C.stagger, tier: C.tier }, true);
      landBlow(true, e, w.dmg * C.vael * P.k, w, { ang: P.f, kb: C.kb, stagger: C.stagger, tier: C.tier });
    }
    for (const R of [P.me, P.him]) {
      FX.cut(T.x, T.y, 50, Math.atan2(Math.sin(R.out) * TILT, Math.cos(R.out)), 240, 7, { c: R === P.me ? '#f4ecff' : '#b49cff', dark: '#05030f', life: 0.34 });
      FX.slash({ x: T.x - Math.cos(R.out) * 60, y: T.y - Math.sin(R.out) * 60, ang: R.out, z: 50, thrust: true, w: 26, len: 160, sweep: 0.04, life: 0.3, cols: VS.stab });
    }
    FX.ring(T.x, T.y, 20, 170, PAIR.col, 0.45, 9); FX.ring(T.x, T.y, 10, 110, '#f4ecff', 0.3, 5);
    FX.bitBurst(T.x, T.y, 50, 26, { speed: 300, up: 240, cols: ['#f4ecff', '#b49cff', '#8a6cff', '#1a0e46'] });
    FX.crack(T.x, T.y, 70);
    Sfx.play('slashHeavy'); Sfx.play('vaelParry'); Cam.shake(10, 0.32); feel(3);
  },
  end(p, w, P) {
    if (w.dead) return;
    w.m.sheath = false; w.m.hot = P.mm.hot;
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const t = P.t, O = CROSSOATH, A = AP.IAI;
    if (t < O.draw) return mixPose(base, A.G, smooth(clamp(t / 0.25, 0, 1)));
    if (t < O.draw + O.dash) return mixPose(A.G, A.S, smooth(clamp((t - O.draw) / 0.06, 0, 1)));
    if (t < O.sheathe) return mixPose(A.S, A.F, smooth(clamp((t - O.draw - O.dash) / 0.15, 0, 1)));
    // the click of the sheathe, then up
    const k = (t - O.sheathe) / (O.dur - O.sheathe);
    return k < 0.15 ? mixPose(A.F, A.G, smooth(k / 0.15) * 0.7) : mixPose(mixPose(A.F, A.G, 0.7), base, smooth((k - 0.15) / 0.85));
  },
};

// ---------------------------------------------------------------- Thole: two of them, for the user to pick from

// Beams for a pair skill: rays(t) gives the beams to draw now ({ x, y, u, ang, len, w }), orbs(t) the gathering orbs
// ({ x, y, u, r }); it goes when the pair skill ends.
class PairRays {
  constructor(P, rays, orbs) { Object.assign(this, { P, rays, orbs, t: 0, dead: false, x: G.player.x, y: G.player.y, z: 0, light: [90, 70, 220] }); }
  update(dt) { this.t += dt; if (G.player.pairOn !== this.P) this.dead = true; }
  draw(ctx) {
    for (const r of this.rays(this.P) || []) if (r.w > 0.3) shadeRay(ctx, r.x, r.y, r.u, r.ang, r.len, r.w, this.t, { from: r.from || 0, r: r.glow || 30, rw: 3, a: r.a || 0.24, u2: r.u2 });
    for (const o of this.orbs(this.P) || []) {
      const [X, Y] = thScr(o.x, o.y, o.u), L = PixLayer.begin(ctx);
      thMotePx(L, X, Y, o.r, Math.floor(this.t * 30), 3, 4, SHADE_RAY);
      L.end();
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X / ART_S, Y / ART_S, 12 + o.r * 3, '#8a6cff', 0.45); ctx.restore();
    }
  }
}
// where his beam comes from: his sword's point, or the Gloamblade's shadow hand (as Outcry's)
function pairMuzzle(p) {
  const J = p.rig && p.rig.J;
  if (!J) return { x: p.x + Math.cos(p.thU) * 40, y: p.y + Math.sin(p.thU) * 40, u: 50 };
  const q = typeof JOB !== 'undefined' && JOB.on === 'gloam' ? hunterHandL(J) : hunterBlade(J).tip;
  return { x: q.x, y: q.y, u: clamp(q.u, 14, 80) };
}
// every enemy a lane hits, at most every `every` seconds each
function pairLane(P, x, y, ang, len, wide, every, hit) {
  const s = Shape.lane(x, y, ang, len, wide);
  P.last = P.last || new Map();
  for (const e of G.enemies) {
    if (e.dead || e.hidden || (e.z || 0) > 90 || ['corpse', 'dying', 'intro'].includes(e.state) || !Shape.hits(s, e)) continue;
    const key = e, was = P.last.get(key) || -9;
    if (G.simTime - was < every) continue;
    P.last.set(key, G.simTime);
    hit(e);
  }
}
const tholePose = (st, k) => ({ ...TH_EASE, two: 1, crouch: 14, lean: st === 'windup' ? 0.2 : 0.5, head: 0, stand: [[-18, 13], [18, -11]], hR: { f: st === 'windup' ? 6 : 24, s: 6, u: -4 }, hL: { f: st === 'windup' ? 6 : 22, s: 0, u: -4 }, wy: 0, wp: 0.1, k });

// Thole's shadow, for both of these, goes over into his corrupted form (his `wild` channel: the knight torn into the
// beast on four) and fires his Outcry the way the boss does in phase 2: every hand round an orb, shoved out in front.
// wild: the first poses as he goes over; gather: the hands round the orb, k the orb's size; fire: it shoved out and
// open-jawed (n wobbles it as he hauls); back: the knight again.
const THWILD = {
  wild: k => ({ ...TH_WILD, crouch: 22, lean: 1.5, arch: 0.2, head: -0.35, tilt: 0.3, jaw: 0.5, hot: 1, spill: 1, surge: 0.5, k }),
  // (over the last part of the gather the orb is already brought down in front of him, so it is in place, and the
  // beam's source, before it fires: it never drops as the beam starts)
  gather: k => ({ ...TH_WILD, crouch: 14 + 5 * k, fwd: -21 - 8 * smooth(clamp((k - 0.55) / 0.4, 0, 1)), lean: 1.26 + 0.12 * k, arch: 0.36 + 0.1 * k, head: -0.2 * k, jaw: 0.6 + 0.4 * k, hot: 1, spill: 1, surge: 0.8, gather: 1, feed: 1 - smooth(clamp((k - 0.55) / 0.4, 0, 1)), thrust: smooth(clamp((k - 0.55) / 0.4, 0, 1)), orb: 0.15 + 0.6 * k, k: 2.2 }),
  fire: n => ({ ...TH_WILD, crouch: 16 + 2 * n, fwd: -29, lean: 1.45, arch: -0.13, twist: 0.1 * n, hyaw: -0.1 * n, head: 0.18, neck: 0.5, jaw: 1.2, hot: 1, spill: 1, surge: 0.9, gather: 1, thrust: 1, orb: 0.75 + 0.05 * n, k: 4.5 }),
  back: k => ({ ...TH_EASE, k }),
};
// it comes over him: a burst of the dark round him and his cry
function tholeTurns(w) {
  shadeBurst(w.x, w.y, 14, 70, 40);
  FX.ring(w.x, w.y, 10, 120, PAIR.col, 0.4, 7);
  FX.bitBurst(w.x, w.y, 40, 18, { speed: 220, up: 200, cols: SHADE_BITS });
  Sfx.play('thStill'); Cam.shake(4, 0.2);
}
// where his orb is, in the world, while it is shoved out in front of him (from his chest, as his model places it)
function tholeOrbAt(w) {
  // the orb as his model last drew it (as the boss's own beam does), so the beam always comes out of it
  const S = w.rig && w.rig.spr, o = S && S.orb;
  if (o && o.at) return { x: w.x + o.at.x / ART_S, y: w.y + o.at.y / ART_S, u: Math.max(14, (w.z || 0) + o.at.u / ART_S) };
  const J = w.rig && w.rig.J, c = J && J.chest ? J.chest : { x: w.x, y: w.y, u: 60 }, a = w.ang;
  return { x: c.x + Math.cos(a) * THWILD_ORB.f, y: c.y + Math.sin(a) * THWILD_ORB.f, u: c.u + THWILD_ORB.u };
}
const THWILD_ORB = { f: 30, u: 6 };

// Mirror Outcry: Thole, gone over into his corrupted form, stands right behind him on his line and fires his Outcry
// into the hunter's back; he takes it through himself and it goes on out of his blade on the same line, wider.
// back: how far behind him Thole stands; wild: when he has gone over; gather, fire: the orb, then the beam; catch:
// when it reaches him; beam: how long it runs; w, wOut: how thick it is going in and coming out.
const MIRROR = { back: 190, wild: 0.45, gather: 0.5, fire: 1.2, catch: 1.28, beam: 1.05, dur: 2.9, w: 9, wOut: 15, len: 620,
  hit: { mult: 1.5, every: 0.14, wide: 80, kb: 150, stagger: 5, tier: 2 }, end: { mult: 3.4, wide: 100, kb: 320, stagger: 12, tier: 3 } };
const PAIR_THOLE = {};
PAIR_THOLE.mirror = {
  name: 'Mirror Outcry', turn: 12,
  start(p, w, P) {
    const M = MIRROR, a = P.ang, q = { x: p.x - Math.cos(a) * M.back, y: p.y - Math.sin(a) * M.back, r: 40 };
    keepInRoom(q, 40);
    pairBring(w, q.x, q.y, a);
    w.x = q.x; w.y = q.y; w.ang = a;
    w.state = 'pair'; w.t = 0;
    P.dur = M.dur; P.f = a; P.t2 = M.catch + M.beam; P.at = q;
    P.rays = new PairRays(P, P => this.rays(p, w, P), () => []);
    G.projectiles.push(P.rays);
    tholeTurns(w);
    p.thU = a;
  },
  rays(p, w, P) {
    const t = P.t, M = MIRROR, out = [];
    if (t < M.fire || t > P.t2 + 0.12) return out;
    const end = clamp((P.t2 + 0.12 - t) * 7, 0, 1), on = clamp((t - M.fire) * 12, 0, 1), q = tholeOrbAt(w), m = pairMuzzle(p), pulse = 1 + 0.08 * Math.sin(t * 40);
    // Thole's, into his back: it runs on the hunter's own line, and stops at him
    const back = { x: p.x - Math.cos(P.f) * 10, y: p.y - Math.sin(P.f) * 10 }, into = Math.max(0, dist(q, back)) * clamp((t - M.fire) / (M.catch - M.fire), 0, 1);
    out.push({ x: q.x, y: q.y, u: q.u, ang: angTo(q, back), len: into, w: M.w * on * end * pulse, glow: 34, u2: m.u, a: 0.26 });
    // and on out of his blade, the same line, wider
    if (t >= M.catch) {
      const grow = clamp((t - M.catch) * 8, 0, 1);
      out.push({ x: m.x, y: m.y, u: m.u, ang: P.f, len: Math.min(M.len, Math.max(60, rayToEdge(m.x, m.y, P.f))) * grow, w: M.wOut * grow * end * pulse, from: 1, glow: 44, a: 0.3 });
    }
    return out;
  },
  shadow(w, P) { w.x = P.at.x; w.y = P.at.y; return P.f; },
  shadowPose(w, P) {
    const t = P.t, M = MIRROR;
    if (t < M.gather) return THWILD.wild(2.4);
    if (t < M.fire) return THWILD.gather(smooth((t - M.gather) / (M.fire - M.gather)));
    if (t < P.t2) return THWILD.fire(Math.sin(t * 7));
    return THWILD.back(t < P.t2 + 0.3 ? 2.6 : 1.5);
  },
  step(p, w, P, dt) {
    const t = P.t, M = MIRROR;
    if (t >= M.gather && t < M.fire) {
      const k = (t - M.gather) / (M.fire - M.gather), q = tholeOrbAt(w);
      Cam.shake(1 + 3 * k, 0.1);
      if (Math.random() < dt * (20 + 40 * k)) { const a = rand(TAU), r = rand(50, 110); FX.bit(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, { z: q.u, vx: -Math.cos(a) * r * 3, vy: -Math.sin(a) * r * 3, vz: 0, grav: 0, life: 0.3, cols: SHADE_BITS }); }
    }
    if (t >= M.fire && !P.fired) { P.fired = true; Sfx.play('thBeam'); Cam.shake(6, 0.25); const q = tholeOrbAt(w); FX.ring(q.x, q.y, 10, 90, PAIR.col, 0.35, 6); }
    if (t >= M.catch && !P.caught) {
      P.caught = true; Sfx.play('thBeam'); Sfx.play('slashHeavy'); Cam.shake(10, 0.35); feel(3);
      const m = pairMuzzle(p); FX.burst(m.x, m.y, 20, '#e4d8ff', { z: m.u, speed: 320 }); FX.ring(p.x, p.y, 20, 160, PAIR.col, 0.45, 9); FX.crack(p.x, p.y, 60);
    }
    if (t >= M.catch && t < P.t2) {
      const H = M.hit, m = pairMuzzle(p), len = Math.min(M.len, rayToEdge(p.x, p.y, P.f));
      pairLane(P, p.x, p.y, P.f, len, H.wide, H.every, e => { if (p.strike(e, p.atkP * H.mult * p.skillP * P.k, { id: 'MIRROR', kb: H.kb, stagger: H.stagger, tier: H.tier, ang: P.f }, true)) feel(1, e); landBlow(true, e, w.dmg * 0.3 * P.k, w, { ang: P.f, kb: 0, stagger: 0, tier: 1 }); });
      Cam.shake(3, 0.1);
      const ex = p.x + Math.cos(P.f) * len, ey = p.y + Math.sin(P.f) * len;
      if (Math.random() < dt * 50) FX.bitBurst(ex, ey, 14, 4, { ang: P.f + Math.PI, spread: 1.3, speed: 320, up: 240, cols: SHADE_BITS });
      if (Math.random() < dt * 40) FX.bitBurst(m.x, m.y, m.u, 2, { speed: 200, up: 120, cols: SHADE_BITS });
    }
    // the last of it goes out as one blow down the line
    if (t >= P.t2 && !P.last1) {
      P.last1 = true;
      const E = M.end;
      pairLane(P, p.x, p.y, P.f, Math.min(M.len, rayToEdge(p.x, p.y, P.f)), E.wide, 0, e => p.strike(e, p.atkP * E.mult * p.skillP * P.k, { id: 'MIRROR', kb: E.kb, stagger: E.stagger, tier: E.tier, ang: P.f }, true));
      FX.slash({ src: p, ang: P.f, z: 46, thrust: true, w: 30, len: 340, sweep: 0.04, life: 0.3, cols: VS.stab });
      Sfx.play('thCut', 2); Cam.shake(7, 0.25);
    }
    if (t >= P.t2 + 0.1 && !P.back) { P.back = true; shadeBurst(w.x, w.y, 8, 60, 30); }
    // the beam into his back pushes him on a little
    const push = t >= M.catch && t < P.t2 ? 20 : 0;
    p.fvx = Math.cos(P.f) * push; p.fvy = Math.sin(P.f) * push; p.z = 0;
    p.thU = P.f; p.atkAng = p.thU;
    p.dY = Math.max(0, w.y - p.y) + 12;
  },
  end(p, w, P) { if (!w.dead) { w.state = 'chase'; w.t = 0; w.move = null; } },
  pose(p, P, base) {
    const t = P.t, M = MIRROR, A = AP.OUTCRY, G2 = A.G2 || A.G;
    if (t < M.catch) return mixPose(base, G2, smooth(clamp(t / 0.5, 0, 1)));
    if (t < M.catch + 0.08) return mixPose(G2, A.S, smooth((t - M.catch) / 0.08));
    if (t < P.t2) { const s = mixPose(A.S, A.F, 0.5 + 0.5 * Math.sin(t * 30)); s.k = 5; return s; }
    return mixPose(A.F, base, smooth(clamp((t - P.t2) / 0.5, 0, 1)));
  },
};

// An afterimage: a copy of a body's last drawn sprite, washed violet, left where it was and fading (with a streak to
// where it went). Uses Rourke's snapshot (rkSnap), so any rig with a drawn sprite can leave one.
class PairEcho {
  constructor(who, to) { try { this.spr = who.rig && who.rig.J && who.rig.J.root ? rkSnap(who, '#7a5cff', 0.55) : null; } catch (e) { this.spr = null; } Object.assign(this, { x: who.x, y: who.y, z: 0, t: 0, life: 0.4, dead: !this.spr && !to, to, from: { x: who.x, y: who.y } }); }
  update(dt) { this.t += dt; if (this.t > this.life) { this.dead = true; if (this.spr) rkFree(this.spr); } }
  draw(ctx) {
    const k = 1 - this.t / this.life;
    if (this.spr) sprDraw(ctx, this.spr, this.spr.x, this.spr.y, { alpha: 0.6 * k });
    // the zip: a few thin lines from where it was to where it went, gone first at the tail
    if (!this.to) return;
    const L = PixLayer.begin(ctx), f = this.from, T = this.to;
    for (let i = 0; i < 5; i++) {
      const h = 14 + i * 13, off = (i - 2) * 3;
      for (let q = Math.min(1, this.t * 2.5 + 0.05); q <= 1; q += 0.015) {
        const [X, Y] = thScr(lerp(f.x, T.x, q), lerp(f.y, T.y, q) + off, h);
        if (hash2(Math.floor(q * 70), i, 3) < 0.25) continue;
        L.dot(Math.round(X), Math.round(Y), SHADE_RAY[q > 0.8 ? 6 : i % 2 ? 4 : 3]);
      }
    }
    L.end();
  }
}
function pairZip(who, to) {
  G.projectiles.push(new PairEcho(who, { x: to.x, y: to.y })); Sfx.play('pairZip');
  FX.ring(to.x, to.y, 8, 60, PAIR.col, 0.25, 4);
  FX.dust(who.x, who.y, 4, null, { speed: 120, size: 7 });
}

// Father and Son (the user's idea): the two of them blink to each other's sides (each in two zips, leaving
// afterimages), and stand shoulder to shoulder; Thole goes over into his corrupted form, they gather together, and fire
// at once: two beams side by side that meet a little way out and go on as one huge Outcry.
// away: how far off Thole starts; zips: when the two blinks happen; gap: how far apart they end up, side to side;
// charge, fire, beam: the charge, then the beams; meet: how far out the two beams become one; w: how wide that is.
const FATHERSON = { away: 240, zips: [0.16, 0.34], gap: 92, charge: 0.55, fire: 1.4, beam: 1.1, dur: 3.0, meet: 130, w: 24, wT: 10, len: 640,
  hit: { mult: 1.4, every: 0.12, wide: 130, kb: 170, stagger: 5, tier: 2 }, end: { mult: 4, wide: 150, kb: 520, stagger: 18, tier: 4 } };
PAIR_THOLE.son = {
  name: 'Father and Son', turn: 14,
  start(p, w, P) {
    const F = FATHERSON, a = P.ang, n = a + Math.PI / 2, sd = Math.sin(n) > 0 ? -1 : 1;
    // he starts off to one side, a little ahead; they meet between, Thole on the far side (up the screen) of him
    const q = { x: p.x + Math.cos(n) * sd * F.away + Math.cos(a) * 40, y: p.y + Math.sin(n) * sd * F.away + Math.sin(a) * 40, r: 40 };
    keepInRoom(q, 40);
    pairBring(w, q.x, q.y, a + Math.PI * 0.5 * -sd);
    const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, r: 40 };
    keepInRoom(mid, 60);
    P.hs = [{ x: p.x, y: p.y }, { x: lerp(p.x, mid.x, 0.5) - Math.cos(a) * 30, y: lerp(p.y, mid.y, 0.5) - Math.sin(a) * 30 }, { x: mid.x - Math.cos(n) * sd * F.gap / 2, y: mid.y - Math.sin(n) * sd * F.gap / 2 }];
    P.ts = [{ x: q.x, y: q.y }, { x: lerp(q.x, mid.x, 0.5) + Math.cos(a) * 30, y: lerp(q.y, mid.y, 0.5) + Math.sin(a) * 30 }, { x: mid.x + Math.cos(n) * sd * F.gap / 2, y: mid.y + Math.sin(n) * sd * F.gap / 2 }];
    P.zi = 0; P.f = a;
    w.state = 'pair'; w.t = 0;
    P.dur = F.dur; P.t2 = F.fire + F.beam;
    P.rays = new PairRays(P, P => this.rays(p, w, P), P => this.orbs(p, w, P));
    G.projectiles.push(P.rays);
    Sfx.play('thSteel');
    p.thU = angTo(p, mid);
  },
  // where the two beams meet, and the big one starts
  meet(p, w, P) {
    const F = FATHERSON, c = { x: (P.hs[2].x + P.ts[2].x) / 2, y: (P.hs[2].y + P.ts[2].y) / 2 };
    return { x: c.x + Math.cos(P.f) * F.meet, y: c.y + Math.sin(P.f) * F.meet, u: (pairMuzzle(p).u + tholeOrbAt(w).u) / 2 };
  },
  orbs(p, w, P) {
    const t = P.t, F = FATHERSON;
    if (t < F.charge || t > F.fire + 0.05) return [];
    const m = pairMuzzle(p), k = smooth((t - F.charge) / (F.fire - F.charge));
    return [{ x: m.x, y: m.y, u: m.u, r: 3 + 11 * k + Math.sin(t * 34) * (1 + k) }];
  },
  rays(p, w, P) {
    const t = P.t, F = FATHERSON;
    if (t < F.fire || t > P.t2 + 0.12) return [];
    const m = pairMuzzle(p), q = tholeOrbAt(w), M = this.meet(p, w, P), on = clamp((t - F.fire) * 10, 0, 1), end = clamp((P.t2 + 0.12 - t) * 6, 0, 1), pulse = 1 + 0.08 * Math.sin(t * 40);
    return [
      // each of theirs, side by side, meeting a little way out
      { x: q.x, y: q.y, u: q.u, ang: angTo(q, M), len: dist(q, M), w: F.wT * on * end * pulse, glow: 30, u2: M.u, a: 0.24 },
      { x: m.x, y: m.y, u: m.u, ang: angTo(m, M), len: dist(m, M), w: F.wT * on * end * pulse, glow: 30, u2: M.u, a: 0.24 },
      // and on as one
      { x: M.x, y: M.y, u: M.u, ang: P.f, len: Math.min(F.len, Math.max(60, rayToEdge(M.x, M.y, P.f))), w: F.w * on * end * pulse, from: 1, glow: 54, a: 0.32 },
    ];
  },
  shadow(w, P, dt) {
    const t = P.t, F = FATHERSON;
    const i = t < F.zips[0] ? 0 : t < F.zips[1] ? 1 : 2;
    if (i > (P.wz || 0)) { pairZip(w, P.ts[i]); P.wz = i; }
    w.x = P.ts[i].x; w.y = P.ts[i].y;
    if (i < 2) return angTo(w, P.ts[2]);
    return P.f;
  },
  shadowPose(w, P) {
    const t = P.t, F = FATHERSON;
    if (t < F.zips[1] + 0.05) return { ...TH_EASE, crouch: 18, lean: 0.5, k: 4 };
    if (t < F.charge) { if (!P.turned) { P.turned = true; tholeTurns(w); } return THWILD.wild(2.6); }
    if (t < F.fire) return THWILD.gather(smooth((t - F.charge) / (F.fire - F.charge)));
    if (t < P.t2) return THWILD.fire(Math.sin(t * 9) * 0.6);
    return THWILD.back(t < P.t2 + 0.3 ? 2.6 : 1.5);
  },
  step(p, w, P, dt) {
    const t = P.t, F = FATHERSON;
    const i = t < F.zips[0] ? 0 : t < F.zips[1] ? 1 : 2;
    if (i > P.zi) { pairZip(p, P.hs[i]); P.zi = i; Sfx.play('dash'); }
    const T = P.hs[i];
    if (t >= F.charge && t < F.fire) {
      if (!P.chg) { P.chg = true; Sfx.play('fsCharge'); }
      // it gathers in both of them: the floor shakes harder and harder, and the dark is pulled in
      const k = (t - F.charge) / (F.fire - F.charge);
      Cam.shake(1 + 4 * k, 0.1);
      for (const m of [pairMuzzle(p), tholeOrbAt(w)]) if (Math.random() < dt * (20 + 40 * k)) { const q = rand(TAU), r = rand(60, 140); FX.bit(m.x + Math.cos(q) * r, m.y + Math.sin(q) * r, { z: m.u, vx: -Math.cos(q) * r * 3, vy: -Math.sin(q) * r * 3, vz: 0, grav: 0, life: 0.3, cols: SHADE_BITS }); }
      if (Math.random() < dt * 12) FX.dust(p.x + rand(-60, 60), p.y + rand(-30, 30), 1, null, { speed: 60, size: 7 });
      if (!P.rang && k > 0.3) { P.rang = true; FX.ring((p.x + w.x) / 2, (p.y + w.y) / 2, 10, 170, PAIR.col, 0.6, 6); Sfx.play('thSteel'); }
    }
    if (t >= F.fire && !P.fired) { P.fired = true; Sfx.play('thBeam'); Sfx.play('thSlam', 1); Sfx.play('fsBeam'); Cam.shake(12, 0.4); feel(3); const M = this.meet(p, w, P); FX.ring(M.x, M.y, 20, 200, PAIR.col, 0.5, 10); FX.burst(M.x, M.y, 20, '#e4d8ff', { z: M.u, speed: 320 }); FX.crack(p.x, p.y, 70); }
    if (t >= F.fire && t < P.t2) {
      const H = F.hit, M = this.meet(p, w, P), c = { x: (p.x + w.x) / 2, y: (p.y + w.y) / 2 }, len = Math.min(F.len + F.meet, rayToEdge(c.x, c.y, P.f));
      pairLane(P, c.x, c.y, P.f, len, H.wide, H.every, e => { if (p.strike(e, p.atkP * H.mult * p.skillP * P.k, { id: 'FATHERSON', kb: H.kb, stagger: H.stagger, tier: H.tier, ang: P.f }, true)) feel(1, e); landBlow(true, e, w.dmg * 0.4 * P.k, w, { ang: P.f, kb: 0, stagger: 0, tier: 1 }); });
      Cam.shake(4, 0.1);
      const ex = c.x + Math.cos(P.f) * len, ey = c.y + Math.sin(P.f) * len;
      if (Math.random() < dt * 60) FX.bitBurst(ex, ey, 14, 5, { ang: P.f + Math.PI, spread: 1.3, speed: 340, up: 260, cols: SHADE_BITS });
      if (Math.random() < dt * 40) FX.bitBurst(M.x, M.y, M.u, 2, { speed: 220, up: 140, cols: SHADE_BITS });
      if (Math.random() < dt * 30) FX.dust(p.x - Math.cos(P.f) * 20, p.y - Math.sin(P.f) * 20, 1, P.f + Math.PI, { speed: 200, size: 9 });
    }
    if (t >= P.t2 && !P.last1) {
      P.last1 = true;
      const E = F.end, c = { x: (p.x + w.x) / 2, y: (p.y + w.y) / 2 };
      pairLane(P, c.x, c.y, P.f, Math.min(F.len + F.meet, rayToEdge(c.x, c.y, P.f)), E.wide, 0, e => p.strike(e, p.atkP * E.mult * p.skillP * P.k, { id: 'FATHERSON', kb: E.kb, stagger: E.stagger, tier: E.tier, ang: P.f }, true));
      Sfx.play('thCut', 2); Cam.shake(9, 0.3);
    }
    if (t >= P.t2 + 0.1 && !P.back) { P.back = true; shadeBurst(w.x, w.y, 8, 60, 30); }
    // the beam pushes them both back a little the whole time it is out
    if (t >= F.fire && t < P.t2) for (const q of [P.hs[2], P.ts[2]]) { q.x -= Math.cos(P.f) * 22 * dt; q.y -= Math.sin(P.f) * 22 * dt; }
    p.fvx = (T.x - p.x) / dt; p.fvy = (T.y - p.y) / dt; p.z = 0;
    p.thU = i < 2 ? angTo(p, T === P.hs[0] ? P.hs[1] : T) : turnToward(p.thU, P.f, 14 * dt); p.atkAng = p.thU;
    p.dY = 0;
  },
  end(p, w, P) { if (!w.dead) { w.state = 'chase'; w.t = 0; w.move = null; } },
  pose(p, P, base) {
    const t = P.t, F = FATHERSON, A = AP.OUTCRY, G2 = A.G2 || A.G;
    if (t < F.charge) return mixPose(base, A.G, smooth(clamp(t / 0.2, 0, 1)) * 0.5);
    if (t < F.fire) return mixPose(base, G2, smooth(clamp((t - F.charge) / 0.3, 0, 1)));
    if (t < F.fire + 0.08) return mixPose(G2, A.S, smooth((t - F.fire) / 0.08));
    if (t < P.t2) { const s = mixPose(A.S, A.F, 0.5 + 0.5 * Math.sin(t * 34)); s.k = 5; return s; }
    return mixPose(A.F, base, smooth(clamp((t - P.t2) / 0.5, 0, 1)));
  },
};
// (the user picked Father and Son, 2026-12-07; ?tholepair=mirror still plays the other)
PAIRS.thole = PAIR_THOLE[new URLSearchParams(location.search).get('tholepair') === 'mirror' ? 'mirror' : 'son'];

// ---------------------------------------------------------------- a weapon handed to him

// While a pair skill has P.blade set, he holds that weapon instead of his own (or the Mourncaller's scythe): his look
// with its blade and colours. lend: { id, blade, tint } (the blade's shape from BLADES, its colours).
const PAIR_LENT = {
  // Chiyo's katana, as her shadow's: black steel and a violet edge
  // the serpent's greatsword, as its shadow's: broad and straight, black iron with a violet edge
  serpent: { id: 'serpent', blade: { half: [[0, 1.3, 1.3], [0.06, 1.4, 1.4], [0.08, 4.4, 4.4], [0.115, 4.4, 4.4], [0.135, 2.8, 2.8], [0.82, 2.6, 2.6], [0.94, 1.8, 1.3], [1, 0.1, 0.1]], core: [0.15, 0.8] },
    tint: { steel: ['#06050c', '#16122a', '#4a3a8c', '#d8ccff'], guard: ['#0a0812', '#2a2048', '#8a70e0'], grip: '#1a1230', soul: ['#4a22b8', '#8a6cff', '#f0e6ff'], edgeGlow: '#8a6cff' }, smear: ['#2a1478', '#7a5cff', '#e6dcff'] },
  chiyo: { id: 'chiyo', blade: { ...BLADES.katana, sheath: ['#040308', '#0e0a1c', '#241a44', '#6a4cc0'] }, tint: { steel: ['#05040a', '#120e22', '#3a2a78', '#c8b4ff'], guard: ['#08060e', '#241a44', '#7a5cff'], grip: '#140c2a', soul: ['#4a22b8', '#8a6cff', '#f0e6ff'], edgeGlow: '#8a6cff' }, smear: ['#2a1478', '#7a5cff', '#e6dcff'] },
};
function pairLook(key, L) {
  const k = key + '|lent:' + L.id;
  if (HUNTER_PAL[k]) return k;
  const { chars, R, ...own } = HUNTER_PAL[key] || HUNTER_PAL.A;
  HUNTER_PAL[k] = { ...own, ...L.tint, blade: L.blade, lent: true };
  STYLES[k] = { ...(STYLES[key] || STYLES.A), smear: L.smear[0], smearCore: L.smear[1], smearEdge: L.smear[2] };
  return k;
}
{
  const style0 = gearStyle;
  gearStyle = function () { const k = style0(), P = G.player && G.player.pairOn; return P && P.blade ? pairLook(k, P.blade) : k; };
}
// his sword hand, in the world
function pairHandR(p) {
  const J = p.rig && p.rig.J;
  if (!J) return { x: p.x, y: p.y, u: 40 };
  const b = hunterBlade(J), t = b.tip, i = b.inner, k = 0.4 / 0.66;
  return { x: i.x + (i.x - t.x) * k, y: i.y + (i.y - t.y) * k, u: i.u + (i.u - t.u) * k };
}

// A katana in the air, turning end over end on its way from one hand to another (only to look at).
// from(), to(): where it leaves and where it goes; t0, t1: when; arc: how high it goes; spin: turns a second.
class PairThrown {
  constructor(P, from, to, t0, t1, o = {}) { Object.assign(this, { P, from, to, t0, t1, arc: o.arc || 50, spin: o.spin || 3.2, len: o.len || 44, lend: o.lend || PAIR_LENT.chiyo, wide: o.wide || 2, x: 0, y: 0, z: 0, dead: false, light: [110, 80, 230] }); }
  update() {
    const P = this.P;
    if (G.player.pairOn !== P || P.t > this.t1) { this.dead = true; return; }
    this.on = P.t >= this.t0;
    if (!this.on) return;
    const k = clamp((P.t - this.t0) / (this.t1 - this.t0), 0, 1), a = this.a = this.a || this.from(), b = this.to();
    this.k = k; this.x = lerp(a.x, b.x, k); this.y = lerp(a.y, b.y, k); this.z = lerp(a.u, b.u, k) + Math.sin(Math.PI * k) * this.arc;
  }
  draw(ctx) {
    if (!this.on) return;
    const L = PixLayer.begin(ctx), [X, Y] = thScr(this.x, this.y, this.z), C = this.lend.tint, steel = C.steel.map(PK), guard = C.guard.map(PK), grip = PK(C.grip), n = this.len;
    const trail = [packRGB(70, 40, 190, 90), packRGB(120, 90, 240, 140)];
    // a few fading copies behind it, where it was turning a moment ago, then the sword itself
    for (const [back, col] of [[0.09, trail[0]], [0.045, trail[1]], [0, null]]) {
      const th = (this.P.t - back) * this.spin * TAU, c = Math.cos(th), s = Math.sin(th) * 0.8;
      for (let i = -10; i <= n; i++) {
        const x = Math.round(X + c * i), y = Math.round(Y + s * i), nx = -Math.round(s * 1.25), ny = Math.round(c);
        if (col) { if (i > 0) L.dot(x, y, col); continue; }
        if (i < -2) { L.dot(x, y, grip); L.dot(x + nx, y + ny, i % 2 ? guard[1] : grip); continue; }
        if (i <= 0) { for (let w = -3; w <= 3; w++) L.dot(x + Math.round(-s * w), y + Math.round(c * w * 0.8), guard[w === 0 ? 2 : 1]); continue; }
        // the blade: two pixels wide, the back dark and the edge bright, brightest near the point
        L.dot(x, y, steel[i > n - 4 ? 3 : 2]); L.dot(x + nx, y + ny, i % 6 === 0 || i > n - 3 ? steel[3] : steel[1]);
        if (this.wide > 2) { L.dot(x - nx, y - ny, steel[1]); L.dot(x + 2 * nx, y + 2 * ny, steel[0]); }
      }
    }
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, X / ART_S, Y / ART_S, 40, '#8a6cff', 0.45); ctx.restore();
  }
}

// Cross Draw (Chiyo; the user's sketch): he zips to one side of the enemy and she to the other, level with it; both
// draw and dash straight across it at once, passing through each other, and stop on the far sides with their backs
// to it; they sheathe together, and on the click ten cuts open on it, holding a boss where it stands (not through a
// mechanic) until the last.
// D: how far out to each side they start; lane: how far up and down the screen their two runs are apart; zip: his
// blink to his side; set, glint, go, dash: the stance, the glint, the run; sheathe, click: the blades going home;
// cuts: the ten after the click, every gap seconds; hold: how long a boss is held.
const RELAY = { reach: 420, ahead: 240, D: 175, lane: 12, past: 30, zip: 0.1, draw: 0.24, glint: 0.5, go: 0.62, dash: 0.11, sheathe: 1.0, click: 1.22, n: 10, gap: 0.09, dur: 2.7, hold: 1.5,
  pass: { mult: 2.2, r: 60, kb: 0, stagger: 6, tier: 2 }, cut: { mult: 0.75, r: 95, kb: 0, stagger: 3, tier: 1, chiyo: 0.4 }, last: { mult: 3.5, r: 110, kb: 220, stagger: 16, tier: 3 } };

PAIRS.chiyo = {
  name: 'Cross Draw', turn: 30,
  start(p, w, P) {
    const R = RELAY, e = P.e = pairPick(p, R.reach);
    P.T = e ? { x: e.x, y: e.y } : { x: p.x + Math.cos(P.ang) * R.ahead, y: p.y + Math.sin(P.ang) * R.ahead };
    if (!e) keepInRoom(P.T, 40);
    const sd = p.x <= P.T.x ? -1 : 1, T = P.T;
    // his side is the one he is already on; his run a little down the screen of hers, so he is the nearer
    P.A = { x: T.x + sd * R.D, y: T.y + R.lane, r: 30 }; P.B = { x: T.x - sd * R.D, y: T.y - R.lane, r: 30 };
    keepInRoom(P.A, 30); keepInRoom(P.B, 30);
    P.Ae = { x: P.B.x - sd * R.past, y: P.A.y, r: 30 }; P.Be = { x: P.A.x + sd * R.past, y: P.B.y, r: 30 };
    keepInRoom(P.Ae, 30); keepInRoom(P.Be, 30);
    // (both blink to their places together, a moment in)
    P.wFrom = { x: w.x, y: w.y };
    w.state = 'pair'; w.t = 0;
    P.dur = R.dur; P.from = { x: p.x, y: p.y }; P.hits = new Set(); P.chits = new Set(); P.cutN = 0;
    P.fA = angTo(P.A, T); P.fB = angTo(P.B, T);
    p.thU = P.fA;
  },
  // the run: slow off the mark, fastest through the middle, then a hard stop
  u(t) { const k = clamp((t - RELAY.go) / RELAY.dash, 0, 1), j = 1 - k; return k < 0.5 ? 1.8 * k * k + 0.1 * k : 1 - 1.8 * j * j - 0.1 * j; },
  pass(P, q, who) {
    const O = RELAY.pass, p = G.player, w = P.w, set = who === p ? P.hits : P.chits, a = who === p ? P.fA : P.fB;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || set.has(e) || ['corpse', 'dying', 'intro'].includes(e.state) || dist(q, e) > O.r + e.r) continue;
      set.add(e);
      if (who === p) p.strike(e, p.atkP * O.mult * p.skillP * P.k, { id: 'RELAY', kb: O.kb, stagger: O.stagger, tier: O.tier, ang: a }, true);
      else landBlow(true, e, w.dmg * O.mult * P.k, w, { ang: a, kb: O.kb, stagger: O.stagger, tier: O.tier });
      FX.cut(e.x, e.y + (who === p ? 8 : -8), 46, Math.atan2(Math.sin(a) * TILT, Math.cos(a)), 120, 3, { c: who === p ? '#f4ecff' : '#c8b4ff', dark: '#05030f', life: 0.22 });
      Sfx.play('slash', 1); feel(1, e);
    }
  },
  shadow(w, P, dt) {
    const t = P.t, R = RELAY;
    if (t < R.zip) { w.x = P.wFrom.x; w.y = P.wFrom.y; return angTo(w, P.B); }
    if (!P.wZip) { P.wZip = true; pairZip(w, P.B); chShadePetals(P.B.x, P.B.y, 40, 10); }
    if (t < R.go) { w.x = P.B.x; w.y = P.B.y; return P.fB; }
    const u = this.u(t), x = lerp(P.B.x, P.Be.x, u), y = lerp(P.B.y, P.Be.y, u);
    if (t < R.go + R.dash) {
      this.pass(P, { x, y }, w);
      if (Math.random() < dt * 60) chShadePetals(x, y, rand(20, 80), 1, 60);
    }
    w.x = x; w.y = y;
    return P.fB;
  },
  shadowPose(w, P) {
    const t = P.t, R = RELAY;
    let pose;
    if (t < R.draw) pose = chShadePose(w, 'draw', 1.6);
    else if (t < R.go) pose = chShadePose(w, 'draw', lerp(1.6, 2.3, clamp((t - R.draw) / (R.go - R.draw), 0, 1)));
    else if (t < R.sheathe) pose = chShadePose(w, 'quick', lerp(0.3, 0.42, clamp((t - R.go) / R.dash, 0, 1)));
    else pose = chShadePose(w, 'quick', lerp(0.42, 0.74 + CH_CLICK + 0.3, clamp((t - R.sheathe) / (R.click + 0.3 - R.sheathe), 0, 1)));
    pose.k = t >= R.go && t < R.go + R.dash ? 6 : 3;
    return pose;
  },
  step(p, w, P, dt) {
    const t = P.t, R = RELAY;
    let x, y;
    if (t < R.zip) { x = P.from.x; y = P.from.y; }
    else if (t < R.go) { x = P.A.x; y = P.A.y; }
    else { const u = this.u(t); x = lerp(P.A.x, P.Ae.x, u); y = lerp(P.A.y, P.Ae.y, u); }
    if (t >= R.zip && !P.zipped) { P.zipped = true; if (dist(P.from, P.A) > 20) pairZip(p, P.A); Sfx.play('dash'); }
    // out of the sheath: the steel shows
    if (t >= R.draw && !P.drawn) { P.drawn = true; Sfx.play('chDraw'); for (const q of [P.A, P.B]) FX.burst(q.x, q.y, 6, '#e4d8ff', { z: 50, speed: 120 }); }
    if (t >= R.glint && !P.glint) { P.glint = true; Sfx.play('chClick'); FX.ring(P.A.x, P.A.y, 10, 80, PAIR.col, 0.3, 4); FX.ring(P.B.x, P.B.y, 10, 80, '#e4d8ff', 0.3, 4); }
    if (t >= R.go && t < R.go + R.dash) {
      if (!P.went) {
        P.went = true; Sfx.play('chDash'); Sfx.play('cdDash'); Sfx.play('slashHeavy');
        // the two runs light up all at once, end to end
        G.projectiles.push(new PairEcho({ x: P.A.x, y: P.A.y }, P.Ae), new PairEcho({ x: P.B.x, y: P.B.y }, P.Be));
        for (const [a, b] of [[P.A, P.Ae], [P.B, P.Be]]) FX.dust(a.x, a.y, 10, angTo(a, b) + Math.PI, { speed: 320, size: 10 });
        Cam.shake(6, 0.12);
      }
      this.pass(P, { x, y }, p);
      // afterimages of both of them all along the run
      if ((P.ech = (P.ech || 0) - dt) <= 0) { P.ech = 0.03; G.projectiles.push(new PairEcho(p), new PairEcho(w)); }
      // through each other in the middle: a beat of stillness, a flash
      if (!P.met && this.u(t) >= 0.5) {
        P.met = true; G.hitstop = Math.max(G.hitstop || 0, 0.09);
        FX.burst(P.T.x, P.T.y, 26, '#f4ecff', { z: 50, speed: 380 }); FX.ring(P.T.x, P.T.y, 10, 190, '#f4ecff', 0.25, 6); FX.ring(P.T.x, P.T.y, 20, 140, PAIR.col, 0.4, 9);
        for (const k of [-1, 1]) FX.cut(P.T.x, P.T.y + k * 10, 50, k * 0.05, 300, 6, { c: k > 0 ? '#f4ecff' : '#c8b4ff', dark: '#05030f', life: 0.3 });
        chShadePetals(P.T.x, P.T.y, 50, 30, 280); FX.crack(P.T.x, P.T.y, 50);
        Sfx.play('chClick'); Cam.shake(11, 0.25); feel(3);
      }
      if (Math.random() < dt * 60) FX.dust(x, y, 1, P.fA + Math.PI, { speed: 150, size: 7 });
    }
    if (t >= R.go + R.dash && !P.stopped) { P.stopped = true; FX.dust(x, y, 8, P.fA + Math.PI, { speed: 200, size: 9 }); chShadePetals(x, y, 40, 10, 140); chShadePetals(w.x, w.y, 40, 10, 140); }
    if (t >= R.sheathe && !P.sheathing) { P.sheathing = true; Sfx.play('chDraw'); }
    if (t >= R.click && !P.clicked) this.click(p, w, P);
    // the ten cuts
    while (P.clicked && P.cutN < R.n && t >= R.click + 0.08 + P.cutN * R.gap) this.cut(p, w, P, P.cutN++);
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = 0;
    p.thU = P.fA; p.atkAng = p.thU;
  },
  // both blades home at once: the click, and whatever they cut is held
  click(p, w, P) {
    const R = RELAY, T = P.T;
    P.clicked = true;
    Sfx.play('chClick'); Sfx.play('vaelSheathe');
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(T, e) > R.cut.r + e.r) continue;
      if (e.isBoss && e === G.boss) pairPin(e, R.hold);
    }
    FX.ring(T.x, T.y, 10, R.cut.r, PAIR.col, 0.3, 6); chShadePetals(T.x, T.y, 60, 12, 120);
    Cam.shake(4, 0.15);
  },
  // one of the ten: a cut across it, mostly level, each a little different; the last one big
  cut(p, w, P, i) {
    const R = RELAY, T = P.T, last = i === R.n - 1, C = last ? R.last : R.cut;
    const a = (i % 2 ? 0 : Math.PI) + rand(-0.5, 0.5);
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(T, e) > C.r + e.r) continue;
      p.strike(e, p.atkP * C.mult * p.skillP * P.k, { id: 'RELAY', kb: C.kb, stagger: C.stagger, tier: C.tier, ang: last ? P.fA : a }, true);
      if (!w.dead) landBlow(true, e, w.dmg * (last ? 1.5 : R.cut.chiyo) * P.k, w, { ang: a, kb: 0, stagger: 0, tier: 1 });
      if (!last) feel(1, e);
    }
    if (!last) {
      FX.cut(T.x + rand(-14, 14), T.y + rand(-8, 8), rand(30, 70), Math.atan2(Math.sin(a) * TILT, Math.cos(a)), rand(110, 160), 3, { c: i % 2 ? '#f4ecff' : '#b49cff', dark: '#05030f', life: 0.18 });
      chShadePetals(T.x, T.y, rand(30, 70), 4, 160);
      Sfx.play('cdTick', i);
      Cam.shake(3, 0.08); G.hitstop = Math.max(G.hitstop || 0, 0.025);
    } else {
      for (const k of [-1, 1]) FX.cut(T.x, T.y, 50, k * 0.35, 260, 7, { c: k > 0 ? '#f4ecff' : '#b49cff', dark: '#05030f', life: 0.34 });
      FX.ring(T.x, T.y, 20, R.last.r * 1.5, PAIR.col, 0.45, 9);
      chShadePetals(T.x, T.y, 50, 30, 260);
      FX.crack(T.x, T.y, 60);
      Sfx.play('cdLast'); Sfx.play('chScatter'); Cam.shake(9, 0.3); feel(3);
    }
  },
  end(p, w, P) { if (!w.dead) { w.m.sword = 'home'; w.state = 'chase'; w.t = 0; w.move = null; } },
  pose(p, P, base) {
    const t = P.t, R = RELAY, A = AP.IAI;
    if (t < R.draw) return base;
    if (t < R.go) return mixPose(base, A.G, smooth(clamp((t - R.draw) / 0.2, 0, 1)));
    if (t < R.go + R.dash) return mixPose(A.G, A.S, smooth(clamp((t - R.go) / 0.06, 0, 1)));
    if (t < R.sheathe) return mixPose(A.S, A.F, smooth(clamp((t - R.go - R.dash) / 0.15, 0, 1)));
    // the click of the sheathe, then up as the cuts open behind him
    const k = (t - R.sheathe) / (R.dur - R.sheathe);
    return k < 0.2 ? mixPose(A.F, A.G, smooth(k / 0.2) * 0.7) : mixPose(mixPose(A.F, A.G, 0.7), base, smooth((k - 0.2) / 0.8));
  },
};

// A crescent of shadow flame, standing on the floor and going straight out until it reaches a wall or its range: it
// burns through everything it passes (each thing once), leaving fire on the floor behind it.
class PairCrescent {
  constructor(P, x, y, ang, o) { Object.assign(this, { P, x, y, z: 0, ang, t: 0, dead: false, R: o.R || 110, speed: o.speed || 900, range: o.range || 560, gone: 0, hit: o.hit, got: new Set(), light: [120, 80, 255] }); this.x0 = x; this.y0 = y; }
  update(dt) {
    const p = G.player, H = this.hit, c = Math.cos(this.ang), s = Math.sin(this.ang);
    this.t += dt;
    if (this.gone) { this.gone += dt; if (this.gone > 0.3) this.dead = true; return; }
    this.x += c * this.speed * dt; this.y += s * this.speed * dt;
    if (dist(this, { x: this.x0, y: this.y0 }) > this.range || rayToEdge(this.x, this.y, this.ang) < 20) { this.gone = 0.001; FX.ring(this.x, this.y, 20, this.R, PAIR.col, 0.4, 8); Cam.shake(6, 0.2); }
    for (const e of G.enemies) {
      if (e.dead || e.hidden || this.got.has(e) || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      const dx = e.x - this.x, dy = e.y - this.y, f = dx * c + dy * s, side = -dx * s + dy * c;
      if (Math.abs(f) > 34 + e.r || Math.abs(side) > this.R + e.r * 0.5) continue;
      this.got.add(e);
      p.strike(e, p.atkP * H.mult * p.skillP * this.P.k, { id: 'SHED', kb: H.kb, stagger: H.stagger, tier: H.tier, ang: this.ang }, true);
      for (let i = 0; i < 3; i++) JobFX.fire(e.x + rand(-14, 14), e.y + rand(-8, 8), rand(30, 50), 7, 0.4);
      feel(3, e);
    }
    // its fire: wisps off its top edge, and a burning floor behind it
    for (let i = 0; i < 2; i++) { const q = rand(-1.2, 1.2); JobFX.fire(this.x - s * this.R * Math.sin(q), this.y + c * this.R * Math.sin(q), rand(16, 30) * Math.cos(q), 5, 0.25, this.R * 0.7 * Math.cos(q)); }
    if (Math.random() < dt * 40) FX.flame(this.x - c * 20 + rand(-1, 1) * this.R * 0.7 * -s, this.y - s * 20 + rand(-1, 1) * this.R * 0.7 * c, { h: rand(12, 24), w: 6, life: 0.7 });
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), c = Math.cos(this.ang), s = Math.sin(this.ang), k = this.gone ? 1 - this.gone / 0.3 : Math.min(1, this.t * 10), tk = Math.floor(this.t * 30);
    const ramp = SHADE_RAY;
    // an arch facing the way it goes, thickest at the top, flickering at its edges
    for (let q = -1.25; q <= 1.25; q += 0.022) {
      const cq = Math.cos(q), x = this.x - s * this.R * Math.sin(q) * k + c * this.R * 0.3 * cq, y = this.y + c * this.R * Math.sin(q) * k + s * this.R * 0.3 * cq, u = 8 + this.R * 0.8 * cq * k;
      const [X, Y] = thScr(x, y, u), w = (1.5 + 7 * cq * cq) * k;
      for (let dy = -Math.ceil(w); dy <= w; dy++) for (let dx = -Math.ceil(w); dx <= w; dx++) {
        const d = Math.hypot(dx, dy * 1.2) / (w + 0.01), n = hash2(Math.floor(X + dx), Math.floor(Y + dy) + tk, 5);
        if (d > 1 || (d > 0.7 && n < 0.45)) continue;
        L.dot(Math.round(X + dx), Math.round(Y + dy), ramp[d > 0.85 ? 1 : d > 0.65 ? 3 : d > 0.4 ? 4 : d > 0.2 ? 5 : 6]);
      }
    }
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const [X, Y] = thScr(this.x, this.y, this.R * 0.5);
    glow(ctx, X / ART_S, Y / ART_S, this.R * 1.3, '#7c5cff', 0.35 * k);
    ctx.restore();
  }
}

// Shed Blade (the Living Sheath; the user's design): the serpent tosses him its sword; he cuts three times with it,
// and ends with a giant crescent of shadow flame; then the sword comes apart in his hands and goes back, as shadow,
// into the serpent's jaws.
// side: how far to his side the serpent's head is; toss, catch: when it lets go and he has it; cuts: when each of the
// three cuts lands; gather, wave: the last cut's wind-up and when the crescent goes; gone: how long the sword takes to
// come apart; home: when it is back in the jaws.
const SHED = { side: 150, toss: 0.3, catch: 0.58, cuts: [0.78, 1.04, 1.32], gather: 1.5, wave: 1.98, unmake: 2.25, gone: 0.45, home: 2.85, dur: 3.05,
  cut: { mult: 2.2, r: 160, arc: 2.4, kb: 160, stagger: 6, tier: 2, step: 34 }, crescent: { mult: 7, kb: 420, stagger: 20, tier: 4 } };

PAIRS.serpent = {
  name: 'Shed Blade', turn: 10,
  start(p, w, P) {
    const S = SHED, a = P.ang, n = Math.sin(a + Math.PI / 2) < 0 ? a + Math.PI / 2 : a - Math.PI / 2;
    const q = { x: p.x + Math.cos(n) * S.side - Math.cos(a) * 40, y: p.y + Math.sin(n) * S.side - Math.sin(a) * 40, r: 40 };
    keepInRoom(q, 40);
    pairBring(w, q.x, q.y, angTo(q, p));
    w.state = 'pair'; w.t = 0;
    P.dur = S.dur; P.f = a; P.cutN = 0; P.from = { x: p.x, y: p.y };
    const b = w.rig.b, grip = () => (b.J && b.J.sword ? { x: b.J.sword.g.x, y: b.J.sword.g.y, u: b.J.sword.g.u } : { x: w.x, y: w.y, u: 40 });
    G.projectiles.push(new PairThrown(P, grip, () => pairHandR(p), S.toss, S.catch, { arc: 70, spin: 2.2, len: 58, wide: 3, lend: PAIR_LENT.serpent }));
    Sfx.play('spHiss');
    p.thU = angTo(p, q);
  },
  shadow(w, P) {
    const t = P.t, S = SHED, b = w.rig.b, p = G.player;
    // it rears with the sword in its jaws, and flings it at him; then watches, and takes it back
    const k = clamp(t / S.toss, 0, 1);
    if (t < S.toss) b.over = { ...SP_SHADE_POSES.rest, hu: 26 + 24 * k, hp: -0.25 * k, hood: 0.5 + 0.5 * k, jaw: 0.2, lit: k, sy: 0.4 - 1.4 * k, sp: 0.45 + 0.5 * k, hy: 0 };
    else if (t < S.toss + 0.15) b.over = { ...SP_SHADE_POSES.rest, hu: 30, hp: 0.25, hood: 1, jaw: 0.9, lit: 1, sy: 1.2, sp: -0.2, hy: 0 };
    else b.over = { ...SP_SHADE_POSES.rest, hu: 34, hp: 0.05, hood: t > S.unmake ? 1 : 0.6, jaw: t > S.unmake && t < S.home ? 0.7 : 0.15, lit: t > S.unmake ? 0.8 : 0.3, hy: 0 };
    if (t >= S.toss && !P.tossed) { P.tossed = true; b.noSword = true; Sfx.play('spSwing', 1); shadeBurst(w.x, w.y, 6, 40, 20); }
    if (t >= S.home && !P.back) {
      P.back = true; b.noSword = false;
      const m = b.mouth(); shadeBurst(m.x, m.y, 14, 60, 20); FX.ring(m.x, m.y, 10, 70, PAIR.col, 0.35, 5); Sfx.play('spHiss');
    }
    return angTo(w, t < S.catch ? p : { x: p.x + Math.cos(P.f) * 200, y: p.y + Math.sin(P.f) * 200 });
  },
  step(p, w, P, dt) {
    const t = P.t, S = SHED, C = S.cut;
    let x = p.x, y = p.y, face = t < S.catch ? angTo(p, w) : P.f;
    if (t >= S.catch && !P.caught) { P.caught = true; P.blade = PAIR_LENT.serpent; P.bladeK = 1; Sfx.play('armour'); Cam.shake(4, 0.15); FX.ring(p.x, p.y, 10, 80, PAIR.col, 0.35, 6); }
    // three cuts, a step in with each
    const n = S.cuts.findIndex(c => t < c), i = n < 0 ? 3 : n;
    if (i > P.cutN && P.cutN < 3) { this.cut(p, w, P, P.cutN); P.cutN++; }
    for (let j = 0; j < 3; j++) { const c0 = S.cuts[j] - 0.12, k = clamp((t - c0) / 0.14, 0, 1); if (k > 0 && k < 1) { x += Math.cos(P.f) * C.step / 0.14 * dt; y += Math.sin(P.f) * C.step / 0.14 * dt; } }
    // the last: the sword raised, burning, then brought down, and the crescent goes
    if (t >= S.gather && t < S.wave) {
      const J = p.rig.J, k = (t - S.gather) / (S.wave - S.gather);
      if (J) { const b = hunterBlade(J); for (let j = 0; j < 2; j++) { const q = Math.random(); JobFX.fire(lerp(b.inner.x, b.tip.x, q), lerp(b.inner.y, b.tip.y, q), rand(14, 26) * (0.5 + k), 5, 0.25, lerp(b.inner.u, b.tip.u, q)); } }
      Cam.shake(1 + 3 * k, 0.1);
      if (!P.rang) { P.rang = true; Sfx.play('thSteel'); FX.ring(p.x, p.y, 10, 120, PAIR.col, 0.5, 6); }
    }
    if (t >= S.wave && !P.waved) {
      P.waved = true;
      G.projectiles.push(new PairCrescent(P, p.x + Math.cos(P.f) * 50, p.y + Math.sin(P.f) * 50, P.f, { R: 115, speed: 950, range: 600, hit: S.crescent }));
      FX.slash({ src: p, ang: P.f, z: 40, ...SLASHES.HEAVY, r: 140, w: 60, cols: VS.cols, sweep: 0.05, life: 0.3 });
      FX.crack(p.x + Math.cos(P.f) * 60, p.y + Math.sin(P.f) * 60, 70);
      Sfx.play('slashHeavy'); Sfx.play('sbWave'); Cam.shake(11, 0.35); feel(3);
    }
    // it comes apart, from the point down, and goes home to the serpent as shadow
    if (t >= S.unmake && P.blade) {
      const k = clamp((t - S.unmake) / S.gone, 0, 1), J = p.rig.J;
      P.bladeK = 1 - k;
      if (J) {
        const b = hunterBlade(J), m = w.rig.b.mouth();
        for (let j = 0; j < 4; j++) {
          const q = (1 - k) + rand(-0.08, 0.04), px = lerp(b.inner.x, b.tip.x, q), py = lerp(b.inner.y, b.tip.y, q), pu = lerp(b.inner.u, b.tip.u, q), T = rand(0.4, 0.6);
          FX.bit(px, py, { z: pu, vx: (m.x - px) / T, vy: (m.y - py) / T, vz: (m.z - pu) / T + 120, grav: 240, life: T, cols: SHADE_BITS });
        }
      }
      if (!P.unmade) { P.unmade = true; Sfx.play('chScatter'); }
      if (k >= 1) { P.blade = null; P.bladeK = undefined; }
    }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = 0;
    p.thU = turnToward(p.thU, face, 16 * dt); p.atkAng = p.thU;
  },
  // one of the three cuts: across, back, and up
  cut(p, w, P, n) {
    const C = SHED.cut, a = P.f, sl = [SLASHES.L1, SLASHES.L2, SLASHES.RISING][n];
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state) || dist(p, e) > C.r + e.r || Math.abs(angDiff(a, angTo(p, e))) > C.arc / 2) continue;
      p.strike(e, p.atkP * C.mult * p.skillP * P.k, { id: 'SHED', kb: C.kb, stagger: C.stagger, tier: C.tier, ang: a }, true);
    }
    FX.slash({ src: p, ang: a, z: 30, ...sl, r: 150, w: (sl.w || 40) * 1.3, cols: VS.cols, big: true, sweep: 0.05, life: 0.22 });
    Sfx.play('slashHeavy', n); Cam.shake(4 + n * 2, 0.15); feel(2);
  },
  end(p, w, P) { P.blade = null; P.bladeK = undefined; if (!w.dead) { w.rig.b.noSword = false; w.state = 'chase'; w.t = 0; w.move = null; } },
  pose(p, P, base) {
    const t = P.t, S = SHED, K = [AP.L1, AP.L2, AP.RISING], H = AP.HEAVY;
    if (t < S.catch - 0.1) return mixPose(base, PAIR_POSES.reach, smooth(clamp((t - S.toss) / 0.2, 0, 1)) * 0.6);
    if (t < S.cuts[0] - 0.12) return mixPose(PAIR_POSES.reach, K[0].G, smooth(clamp((t - S.catch + 0.1) / 0.2, 0, 1)));
    for (let j = 0; j < 3; j++) {
      const c = S.cuts[j], A = K[j], nx = j < 2 ? K[j + 1].G : H.G, end = j < 2 ? S.cuts[j + 1] - 0.12 : S.gather;
      if (t < c) return mixPose(A.G, A.S, smooth(clamp((t - (c - 0.12)) / 0.12, 0, 1)));
      if (t < end) { const k = (t - c) / (end - c); return k < 0.45 ? mixPose(A.S, A.F, smooth(k / 0.45)) : mixPose(A.F, nx, smooth((k - 0.45) / 0.55)); }
    }
    if (t < S.wave) { const g = clonePose(H.G); g.k = 2; return g; }
    if (t < S.wave + 0.1) return mixPose(H.G, H.S, smooth((t - S.wave) / 0.08));
    if (t < S.unmake) return mixPose(H.S, H.F, smooth(clamp((t - S.wave - 0.1) / 0.15, 0, 1)));
    return mixPose(H.F, H.E || base, smooth(clamp((t - S.unmake) / 0.5, 0, 1)));
  },
};

// Long Swing (Hale; the user's team move from the twins' fight, turned round): Hale throws him the end of his rope and
// swings him round himself like a hammer thrower, low, so his blade drags a ring of shadow fire across the floor; he lets
// go at the moment the swing points him at the enemy he aims at, and the hunter comes down out of a high arc in a cleave
// that splits the floor in a long lane, on along the way he aimed.
// r: the rope's length (the ring); toss, catch: the rope thrown, and in his hand; swing: the time a turn takes; fly: the
// arc; arcH: its height; after: the time after landing. ring: the blade's ring; cleave: the landing's lane.
const LONGSWING = { r: 205, toss: 0.4, catch: 0.3, turn: 0.5, fly: 0.55, arcH: 120, after: 0.5, reach: 520,
  ring: { mult: 1.2, reach: 85, every: 0.3, kb: 340, stagger: 5, tier: 2, hale: 1.2 },
  cleave: { mult: 5, len: 300, wide: 80, back: 40, kb: 300, stagger: 16, tier: 4, hale: 2.5 } };
PAIR_POSES.skim = pz({ st: stn(10, -2, 5, 2, [-10, -5, 8], [-4, 5, 14]), crouch: 14, leanF: 0.3, leanS: 0.32, twist: 0.25, hR: { f: -8, s: 24, u: 40 }, hL: { f: 8, s: -30, u: 72 }, bYaw: 2.5, bPitch: -0.7, k: 3 });

// Hale's body while it plays: a pose worked out each step from the phase the move gives him (b.pp)
TW_ACTS.hale.pairSwing = { name: 'Long Swing', line: '', loop: 99, pose: T => {
  const q = T.pp || { ph: 'swing', k: 0 }, P = { ...HALE_IDLE };
  if (q.ph === 'wind') Object.assign(P, { crouch: 6, lean: -0.05, twist: -0.45, side: 0.05, head: 0.06, hL: { f: -8, s: -22, u: -18 } });
  else if (q.ph === 'toss') Object.assign(P, { crouch: 8, lean: 0.22, twist: 0.35, head: 0.12, hL: { f: 28, s: -8, u: -4 } });
  else if (q.ph === 'swing') {
    const w = Math.sin(T.clock * 18) * 0.03;
    Object.assign(P, { crouch: 12 + q.k * 4, lean: -0.22 - q.k * 0.12 + w, twist: 0.12, side: 0.12, head: 0.12, shrug: 0.5, hL: { f: 24, s: -4, u: -14 + q.k * 4 } });
  } else if (q.ph === 'let') { const k = q.k; Object.assign(P, { crouch: lerp(14, 4, k), lean: lerp(0.15, 0, k), twist: lerp(0.5, 0.05, k), head: lerp(-0.2, 0.04, k), shrug: lerp(1, 0, k), hL: { f: lerp(20, 3, k), s: lerp(-18, -15, k), u: lerp(8, -30, k) } }); }
  return haleBreathe(P, T.clock, 0.3);
} };

PAIRS.twinHale = {
  name: 'Long Swing', turn: 40,
  start(p, w, P) {
    const S = LONGSWING, a = P.ang;
    // Hale stands to one side of him (the side up the screen), a rope's length off
    const n = Math.sin(a + Math.PI / 2) < 0 ? a + Math.PI / 2 : a - Math.PI / 2;
    const C = { x: p.x + Math.cos(n) * S.r, y: p.y + Math.sin(n) * S.r, r: 40 };
    keepInRoom(C, S.r * 0.7);
    P.C = C; P.th0 = angTo(C, p);
    // where he comes down: on the enemy he aims at, or straight ahead
    const e = pairPick(p, S.reach);
    const L = e ? { x: e.x, y: e.y, r: 20 } : { x: p.x + Math.cos(a) * 360, y: p.y + Math.sin(a) * 360, r: 20 };
    if (dist(C, L) < S.r + 90) { const o = angTo(C, L); L.x = C.x + Math.cos(o) * (S.r + 120); L.y = C.y + Math.sin(o) * (S.r + 120); }
    keepInRoom(L, 30);
    P.L = L;
    // he goes round the way that keeps Hale on his left; he is let go where the swing points him at L
    let th = angTo(C, L) + Math.PI / 2;
    for (let i = 0; i < 6; i++) th = angTo(this.onRing(P, th), L) + Math.PI / 2;
    const s0 = modp(P.th0 - th, TAU);
    P.sweep = s0 + (s0 >= Math.PI / 2 ? TAU : 2 * TAU);
    P.t1 = S.toss; P.t2 = P.t1 + S.turn * P.sweep / TAU; P.t3 = P.t2 + S.fly; P.dur = P.t3 + S.after;
    P.last = new Map();
    pairBring(w, C.x, C.y, angTo(C, p));
    w.state = 'pair'; w.t = 0;
    const b = w.rig.b;
    w.rig.quiet(() => { b.dir = b.ang = w.ang; b.enter('pairSwing', w.ang); });
    b.pp = { ph: 'wind', k: 0 };
    w.rope = { from: () => twShadeHand(w, 'L'), to: () => (p.rig.J ? hunterHandL(p.rig.J) : { x: p.x, y: p.y, u: 60 }), k: 0 };
    Sfx.play('twLift');
    p.thU = angTo(p, C);
  },
  onRing(P, th) { return { x: P.C.x + Math.cos(th) * LONGSWING.r, y: P.C.y + Math.sin(th) * LONGSWING.r }; },
  // how far round he is: it speeds up through the first third, then runs flat out to the let-go
  theta(P, t) {
    const u = clamp((t - P.t1) / (P.t2 - P.t1), 0, 1), f = (u < 0.3 ? u * u / 0.6 : 0.15 + (u - 0.3)) / 0.85;
    return P.th0 - P.sweep * f;
  },
  shadow(w, P) {
    const t = P.t, S = LONGSWING, p = G.player, b = w.rig.b;
    w.x = P.C.x; w.y = P.C.y;
    let face = angTo(P.C, p);
    if (t < 0.16) b.pp = { ph: 'wind', k: t / 0.16 };
    else if (t < P.t1) b.pp = { ph: 'toss', k: (t - 0.16) / (P.t1 - 0.16) };
    else if (t < P.t2) b.pp = { ph: 'swing', k: clamp((t - P.t1) / (P.t2 - P.t1), 0, 1) };
    else { b.pp = { ph: 'let', k: clamp((t - P.t2) / 0.6, 0, 1) }; face = P.relA; }
    if (w.rope) {
      // the rope goes out to his hand; let go, it whips back in
      if (t < P.t2) w.rope.k = clamp((t - 0.14) / (S.catch - 0.14), 0, 1);
      else { const k = clamp((t - P.t2) / 0.22, 0, 1); w.rope.k = 1 - k; if (P.letAt) w.rope.to = () => P.letAt; if (k >= 1) w.rope = null; }
    }
    b.litOn = t > 0.1 && t < P.t2 + 0.2 ? 1 : 0;
    w.ang = face; b.dir = face;
    return null;
  },
  step(p, w, P, dt) {
    const S = LONGSWING, t = P.t;
    let x = p.x, y = p.y, z = 0, face = angTo(p, P.C);
    if (t < P.t1) {
      if (t >= S.catch && !P.caught) { P.caught = true; Sfx.play('twRope', 1); Cam.shake(4, 0.15); FX.bitBurst(p.x, p.y, 60, 10, { speed: 200, up: 160, cols: SHADE_BITS }); }
      // yanked off his feet
      if (P.caught) z = smooth((t - S.catch) / (P.t1 - S.catch)) * 16;
    } else if (t < P.t2) {
      const th = this.theta(P, t), q = this.onRing(P, th), k = (t - P.t1) / (P.t2 - P.t1);
      x = q.x; y = q.y; z = 16 + Math.sin(th * 2) * 5;
      face = th - Math.PI / 2;
      this.ring(p, w, P, th, q);
      // the blade drags the floor on the outside: a ring of shadow fire, dust and sparks
      const out = { x: q.x + Math.cos(th) * 34, y: q.y + Math.sin(th) * 34 };
      if ((P.fireT = (P.fireT || 0) - dt) <= 0) {
        P.fireT = 0.025;
        FX.flame(out.x + rand(-6, 6), out.y + rand(-4, 4), { h: rand(18, 34) * (0.6 + k), w: rand(7, 11), life: rand(0.45, 0.75), rise: 30 });
        if (Math.random() < 0.5) FX.bit(out.x, out.y, { z: 4, vx: Math.cos(face + Math.PI) * 160 + rand(-60, 60), vy: Math.sin(face + Math.PI) * 160 + rand(-60, 60), vz: rand(80, 200), grav: 500, life: 0.4, cols: ['#ffffff', '#e8dcff', '#8a6cff'] });
      }
      if ((P.dustT = (P.dustT || 0) - dt) <= 0) { P.dustT = 0.06; FX.dust(out.x, out.y, 1, face + Math.PI, { speed: 140, size: 8 }); }
      if ((P.ringT = (P.ringT || 0) - dt) <= 0) { P.ringT = 0.26; FX.ring(P.C.x, P.C.y, S.r + 10, S.r + 70, PAIR.col, 0.25, 4); Sfx.play('twSwing', 2); }
    } else {
      // let go: off along the swing, up, and round onto where he aimed
      if (!P.flung) {
        P.flung = true;
        const th = this.theta(P, P.t2);
        P.out = { x: p.x, y: p.y, z: p.z, a: th - Math.PI / 2 };
        P.relA = angTo(P.C, P.L);
        P.letAt = p.rig.J ? hunterHandL(p.rig.J) : { x: p.x, y: p.y, u: 60 };
        const d = dist(P.out, P.L);
        P.mid = { x: P.out.x + Math.cos(P.out.a) * d * 0.45, y: P.out.y + Math.sin(P.out.a) * d * 0.45 };
        P.cleaveA = P.ang;
        Sfx.play('lsRelease'); Sfx.play('twTwang'); Cam.shake(5, 0.2);
        FX.ring(p.x, p.y, 10, 90, PAIR.col, 0.35, 6);
      }
      const k = clamp((t - P.t2) / S.fly, 0, 1), o = P.out, M = P.mid, L = P.L, j = 1 - k;
      if (k < 1) {
        x = j * j * o.x + 2 * j * k * M.x + k * k * L.x; y = j * j * o.y + 2 * j * k * M.y + k * k * L.y;
        z = lerp(o.z, 0, k) + Math.sin(Math.PI * k) * S.arcH;
        face = Math.atan2(2 * j * (M.y - o.y) + 2 * k * (L.y - M.y), 2 * j * (M.x - o.x) + 2 * k * (L.x - M.x));
        if ((P.trailT = (P.trailT || 0) - dt) <= 0) { P.trailT = 0.03; FX.bit(x, y, { z: z + 40, vx: 0, vy: 0, vz: 0, grav: 0, life: 0.35, cols: SHADE_BITS }); }
      } else { x = L.x; y = L.y; face = P.cleaveA; if (!P.landed) { P.landed = true; this.cleave(p, w, P); } }
    }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = z;
    p.thU = turnToward(p.thU, face, (t > P.t2 ? 20 : 40) * dt); p.atkAng = p.thU;
  },
  // everything the dragging blade comes round to
  ring(p, w, P, th, q) {
    const H = LONGSWING.ring, at = { x: q.x + Math.cos(th) * 30, y: q.y + Math.sin(th) * 30 };
    let any = false;
    for (const e of G.enemies) {
      if (e.dead || e.hidden || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      if (dist(at, e) > H.reach + e.r || G.simTime - (P.last.get(e) || -9) < H.every) continue;
      P.last.set(e, G.simTime);
      const out = angTo(P.C, e);
      if (p.strike(e, p.atkP * H.mult * p.skillP * P.k, { id: 'LONGSWING', kb: H.kb, stagger: H.stagger, tier: H.tier, ang: out }, true)) any = true;
      landBlow(true, e, w.dmg * H.hale * P.k, w, { ang: out, kb: H.kb, stagger: H.stagger, tier: H.tier });
      FX.cut(e.x, e.y, 30, th - Math.PI / 2, 80, 3, { c: '#b49cff', dark: '#1a0c3a' });
    }
    if (any) { feel(2); Sfx.play('slash', 1); }
  },
  // the landing: one cleave down a long lane, the floor split along it
  cleave(p, w, P) {
    const C = LONGSWING.cleave, a = P.cleaveA, x0 = p.x - Math.cos(a) * C.back, y0 = p.y - Math.sin(a) * C.back;
    P.last = new Map();
    pairLane(P, x0, y0, a, C.len, C.wide, 9, e => {
      p.strike(e, p.atkP * C.mult * p.skillP * P.k, { id: 'LONGSWING', kb: C.kb, stagger: C.stagger, tier: C.tier, ang: a }, true);
      landBlow(true, e, w.dmg * C.hale * P.k, w, { ang: a, kb: C.kb, stagger: C.stagger, tier: C.tier });
    });
    FX.slash({ src: p, ang: a, z: 30, ...SLASHES.HEAVY, r: 150, w: 60, cols: VS.cols, big: true, sweep: 0.04, life: 0.3 });
    FX.slash({ x: x0, y: y0, ang: a, z: 20, thrust: true, w: 34, len: C.len, sweep: 0.04, life: 0.32, cols: VS.cols, big: true });
    for (let d = 20; d < C.len; d += 30) {
      const fx = x0 + Math.cos(a) * d, fy = y0 + Math.sin(a) * d;
      FX.flame(fx + rand(-10, 10), fy + rand(-6, 6), { h: rand(34, 70), w: rand(9, 13), life: rand(0.45, 0.8), rise: 40 });
      if (d % 90 < 30) FX.crack(fx, fy, 50);
    }
    FX.crack(p.x, p.y, 90);
    FX.dust(p.x, p.y, 16, null, { speed: 300, size: 11, life: 0.7 });
    shadeBurst(p.x, p.y, 20, 90, 30);
    Sfx.play('slashHeavy'); Sfx.play('twAxeStone'); Sfx.play('twTrench'); Cam.shake(12, 0.4); feel(3);
  },
  end(p, w, P) {
    if (w.dead) return;
    w.rope = null;
    const b = w.rig.b;
    w.rig.quiet(() => { b.dir = b.ang; b.enter('rest', b.ang); });
    b.base = { x: w.x, y: w.y }; b.pp = null;
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const t = P.t, S = LONGSWING, H = AP.HEAVY;
    if (t < S.catch) return mixPose(base, PAIR_POSES.reach, smooth(t / S.catch) * 0.7);
    if (t < P.t1 + 0.1) return mixPose(PAIR_POSES.reach, PAIR_POSES.skim, smooth(clamp((t - S.catch) / (P.t1 + 0.1 - S.catch), 0, 1)));
    if (t < P.t2) return clonePose(PAIR_POSES.skim);
    const k = (t - P.t2) / S.fly;
    if (k < 0.4) return mixPose(PAIR_POSES.skim, PAIR_POSES.tuck, smooth(k / 0.4));
    if (k < 0.85) return mixPose(PAIR_POSES.tuck, H.G, smooth((k - 0.4) / 0.45));
    if (k < 1) return mixPose(H.G, H.S, smooth((k - 0.85) / 0.15));
    const r = (t - P.t3) / S.after;
    return r < 0.35 ? mixPose(H.S, H.F, smooth(r / 0.35)) : mixPose(H.F, H.E || base, smooth((r - 0.35) / 0.65));
  },
};

// Short Drop (Hollow): he throws his hook into the enemy he aims at and hauls it up into the air on the rope; the hunter
// runs in under it and cuts it on the way up; at the top Hollow lets the rope run and snaps it short, and it is dropped
// onto the stones, where it lies stunned. With Hale out too, Hale's axe is waiting: he stands under it, the axe already
// up, and brings it down as it lands. On a boss the hook only holds it: no lift, but the cut and the yank still land.
// reach: how far he can pick an enemy; side: how far off Hollow stands; throw, hooked: the hook thrown, and in; go, cut:
// his run in, and his cut; top: when it is highest; drop: when it hits the stones; lift: how high; stun: how long it lies.
const SHORTDROP = { reach: 480, side: 190, throw: 0.2, hooked: 0.42, go: 0.5, cut: 0.8, top: 1.06, drop: 1.32, dur: 1.95, durHale: 2.3, lift: 135, stun: 2.6,
  hook: { mult: 0.8 }, slash: { mult: 3.2, kb: 0, stagger: 8, tier: 2 }, yank: { mult: 3, r: 110, kb: 260, stagger: 12, tier: 3 }, axe: { mult: 4.5, len: 220, wide: 70, stagger: 16, tier: 4 },
  haleBack: 150, haleAt: 1.25 };

// Hollow's body while it plays (b.pp gives the phase)
TW_ACTS.hollow.pairDrop = { name: 'Short Drop', line: '', loop: 99, pose: T => {
  const q = T.pp || { ph: 'haul', k: 0 }, P = { ...HOLLOW_IDLE }, k = q.k;
  if (q.ph === 'wind') Object.assign(P, { crouch: 4, lean: 0.05, twist: -0.5, head: -0.02, hR: { f: -10, s: 16, u: -18 } });
  else if (q.ph === 'throw') Object.assign(P, { crouch: 6, lean: 0.4, twist: 0.4, head: 0.2, turn: -0.2, hR: { f: 30, s: 6, u: -6 }, hL: { f: 6, s: -12, u: -30 } });
  else if (q.ph === 'haul') Object.assign(P, { crouch: lerp(8, 3, k), lean: lerp(0.1, -0.32, k), twist: -0.1, head: lerp(0, -0.36, k), hR: { f: lerp(22, 6, k), s: 6, u: lerp(-14, 18, k) }, hL: { f: lerp(18, 6, k), s: -5, u: lerp(-18, 12, k) } });
  else if (q.ph === 'top') Object.assign(P, { crouch: 2, lean: -0.34, head: -0.4, tilt: 0.25, hR: { f: 6, s: 6, u: 20 }, hL: { f: 6, s: -5, u: 13 } });
  else if (q.ph === 'drop') Object.assign(P, { crouch: lerp(2, 16, k), lean: lerp(-0.3, 0.55, k), head: lerp(-0.4, 0.3, k), shrug: 0.6, hR: { f: lerp(6, 14, k), s: 4, u: lerp(20, -36, k) }, hL: { f: lerp(6, 12, k), s: -4, u: lerp(14, -38, k) } });
  else if (q.ph === 'after') Object.assign(P, { crouch: lerp(16, 0.2, k), lean: lerp(0.5, 0, k), head: lerp(0.3, -0.04, k), tilt: lerp(0, 0.35, k), hR: { f: lerp(14, 3.4, k), s: 8, u: lerp(-34, -39, k) } });
  return hollowSway(P, T.clock, 0.5);
} };

PAIRS.twinHollow = {
  name: 'Short Drop', turn: 12,
  pick(p) { return pairPick(p, SHORTDROP.reach); },
  can(p) { return !!this.pick(p); },
  start(p, w, P) {
    const S = SHORTDROP, e = P.e = this.pick(p), a = angTo(p, e);
    P.boss = !!e.isBoss || !(e instanceof Wolf);
    P.from = { x: p.x, y: p.y }; P.f = a;
    // Hollow off to one side of it, the side up the screen
    const n = Math.sin(a + Math.PI / 2) < 0 ? a + Math.PI / 2 : a - Math.PI / 2;
    const q = { x: e.x + Math.cos(n) * (S.side + e.r), y: e.y + Math.sin(n) * (S.side + e.r), r: 40 };
    keepInRoom(q, 40);
    pairBring(w, q.x, q.y, angTo(q, e));
    w.state = 'pair'; w.t = 0;
    const b = w.rig.b;
    w.rig.quiet(() => { b.dir = b.ang = w.ang; b.enter('pairDrop', w.ang); });
    b.pp = { ph: 'wind', k: 0 };
    w.rope = { from: () => twShadeHand(w, 'R'), to: () => twChest(e), k: 0 };
    // where he cuts from: just short of it, on his side
    const d = Math.max(0, dist(p, e) - e.r - 30);
    P.to = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d };
    // Hale, if he is out too: beyond it, facing back at it, the axe going up
    const h = G.allies.find(o => o !== w && o.type === 'twinHale' && !o.dead && !o.temp && !o.pairOn && o.rig && o.rig.b);
    P.dur = h ? S.durHale : S.dur;
    if (h) {
      P.hale = h;
      const at = { x: e.x + Math.cos(a) * (S.haleBack + e.r * 0.5), y: e.y + Math.sin(a) * (S.haleBack + e.r * 0.5), r: 40 };
      keepInRoom(at, 40);
      pairBring(h, at.x, at.y, angTo(at, e));
      if (h.kit) h.stop(); else h.move = null;
      h.pairOn = P; h.state = 'pair'; h.t = 0; h.sig = null; h.sigNext = null;
    }
    if (!P.boss) { e.releaseToken && e.releaseToken(); e.pairHeld = { open: false, step: (m, dt) => this.hold(m, P, dt) }; e.state = 'stagger'; e.t = 0; e.react = 99; e.move = null; }
    Sfx.play('twLoop');
    p.thU = a;
  },
  // how high it is: hauled up to the top, a moment there, then dropped (falling faster all the way)
  lift(P, t) {
    const S = SHORTDROP;
    if (P.boss || t < S.hooked) return 0;
    if (t < S.top) { const k = (t - S.hooked) / (S.top - S.hooked); return S.lift * (1 - (1 - k) * (1 - k)); }
    if (t < S.top + 0.08) return S.lift + Math.sin((t - S.top) * 40) * 3;
    const k = clamp((t - S.top - 0.08) / (S.drop - S.top - 0.08), 0, 1);
    return S.lift * (1 - k * k);
  },
  hold(e, P, dt) {
    if (G.player.pairOn !== P || P.t >= SHORTDROP.drop) { this.release(e, P); return; }
    e.z = this.lift(P, P.t); e.vz = 0;
  },
  release(e, P) {
    if (!e.pairHeld) return;
    e.pairHeld = null;
    if (e.dead) return;
    e.state = 'air'; e.t = 0; e.vz = 0; e.kx = e.ky = 0; e.tumble = 0; e.rollSide = 1; e.z = 0;
    e.land();
  },
  // a blow on the enemy while it is held (the hold keeps everything else off it)
  hit(e, f) { const H = e.pairHeld; if (H) H.open = true; try { return f(); } finally { if (H && e.pairHeld === H) { H.open = false; e.state = 'stagger'; e.react = 99; } } },

  shadow(w, P) {
    const S = SHORTDROP, t = P.t, e = P.e;
    if (w === P.hale) return this.haleStep(w, P);
    const b = w.rig.b;
    b.pp = t < S.throw ? { ph: 'wind', k: t / S.throw } : t < S.hooked ? { ph: 'throw', k: (t - S.throw) / (S.hooked - S.throw) }
      : t < S.top ? { ph: 'haul', k: (t - S.hooked) / (S.top - S.hooked) } : t < S.top + 0.08 ? { ph: 'top', k: 0 }
        : t < S.drop ? { ph: 'drop', k: smooth((t - S.top - 0.08) / (S.drop - S.top - 0.08)) } : { ph: 'after', k: clamp((t - S.drop) / 0.6, 0, 1) };
    b.litOn = t > 0.1 && t < S.drop + 0.2 ? 1 : 0;
    if (w.rope) {
      w.rope.k = clamp((t - S.throw) / (S.hooked - S.throw), 0, 1);
      // let go after the drop: the rope comes back in
      if (t > S.drop + 0.15) { const k = clamp((t - S.drop - 0.15) / 0.2, 0, 1); w.rope.k = 1 - k; if (k >= 1) w.rope = null; }
    }
    if (t >= S.hooked && !P.hooked) {
      P.hooked = true;
      if (!e.dead) this.hit(e, () => landBlow(true, e, w.dmg * S.hook.mult * P.k, w, { ang: angTo(w, e), kb: 0, stagger: P.boss ? 6 : 0, tier: 1 }));
      FX.bitBurst(e.x, e.y, 30, 16, { speed: 180, up: 140, cols: SHADE_BITS }); Sfx.play('twHookStone'); Cam.shake(3, 0.12);
    }
    if (t >= S.drop && !P.dropped) { P.dropped = true; this.drop(w, P); }
    const face = angTo(w, e);
    w.ang = face; b.dir = face;
    return null;
  },
  // Hale: the Headsman's Drop, timed so the axe comes down as it lands
  haleStep(h, P) {
    const S = SHORTDROP, t = P.t, R = h.rig, b = R.b, e = P.e, act = TW_ACTS.hale.hdrop, t0 = S.drop - S.haleAt + 0.19;
    if (!P.haleIn) {
      P.haleIn = true;
      const K = twFulls(act)[0], a = angTo(h, e);
      R.quiet(() => b.enter('hdrop', a, { ox: h.x, oy: h.y, hx: K.x, hy: K.y, rot: a - K.face }));
      P.haleA = a;
    }
    R.at = clamp(Math.max(0, t - t0) + 0.15 * (t < t0 ? t / t0 : 1), 0, 2.15);
    h.x = b.x; h.y = b.y;
    if (t >= S.drop + 0.04 && !P.chopped) { P.chopped = true; this.chop(h, P); }
    return P.haleA;
  },
  drop(w, P) {
    const S = SHORTDROP, Y = S.yank, e = P.e;
    if (!P.boss) { e.pairStun = S.stun; this.release(e, P); }
    if (!e.dead) landBlow(true, e, w.dmg * Y.mult * P.k, w, { ang: angTo(w, e), kb: 0, stagger: Y.stagger, tier: Y.tier });
    for (const o of G.enemies) {
      if (o === e || o.dead || o.hidden || ['corpse', 'dying', 'intro'].includes(o.state) || dist(e, o) > Y.r + o.r) continue;
      landBlow(true, o, w.dmg * Y.mult * 0.5 * P.k, w, { ang: angTo(e, o), kb: Y.kb, stagger: Y.stagger / 2, tier: 2 });
    }
    FX.crack(e.x, e.y, P.boss ? 50 : 80); FX.dust(e.x, e.y, 14, null, { speed: 240, size: 10, life: 0.6 });
    FX.ring(e.x, e.y, 10, Y.r, PAIR.col, 0.35, 6); shadeBurst(e.x, e.y, 14, 60, e.r);
    Sfx.play('twTwang'); Sfx.play('thud', 1); Cam.shake(P.boss ? 6 : 10, 0.3); feel(3);
  },
  chop(h, P) {
    const A = SHORTDROP.axe, e = P.e, a = P.haleA;
    P.last = new Map();
    pairLane(P, h.x, h.y, a, S_AXE_LEN(), A.wide, 9, o => {
      const k = o === e ? 1 : 0.5;
      landBlow(true, o, h.dmg * A.mult * k * P.k, h, { ang: a, kb: 120, stagger: A.stagger * k, tier: A.tier });
    });
    const x = e.x, y = e.y;
    FX.crack(x, y, 110); FX.dust(x, y, 16, null, { speed: 300, size: 11, life: 0.7 });
    for (let d = 0; d < 140; d += 28) FX.flame(x + Math.cos(a) * d + rand(-10, 10), y + Math.sin(a) * d + rand(-6, 6), { h: rand(40, 70), w: rand(9, 13), life: rand(0.45, 0.8), rise: 40 });
    FX.slash({ x: h.x, y: h.y, ang: a, z: 30, thrust: true, w: 30, len: S_AXE_LEN(), sweep: 0.04, life: 0.3, cols: VS.cols, big: true });
    Sfx.play('twAxeStone'); Sfx.play('sdSnap'); Cam.shake(13, 0.4); feel(3);
  },

  step(p, w, P, dt) {
    const S = SHORTDROP, t = P.t, e = P.e;
    let x = p.x, y = p.y, z = 0;
    const face = angTo(p, e);
    if (t >= S.go && t < S.cut) {
      const k = smooth(clamp((t - S.go) / (S.cut - S.go - 0.06), 0, 1));
      x = lerp(P.from.x, P.to.x, k); y = lerp(P.from.y, P.to.y, k);
      if (k < 1 && Math.random() < dt * 40) FX.dust(x, y, 1, face + Math.PI, { speed: 160, size: 7 });
    } else if (t >= S.cut) {
      if (!P.cutDone) this.cut(p, w, P);
      // up after it with the cut, and down again
      const k = clamp((t - S.cut) / 0.5, 0, 1);
      x = P.to.x; y = P.to.y; z = Math.sin(Math.PI * k) * (P.boss ? 18 : 60);
      if (k >= 1 && !P.landed) { P.landed = true; FX.dust(x, y, 6, null, { speed: 140, size: 8 }); }
      // back out of the way of the drop
      if (t > S.top) { const r = smooth(clamp((t - S.top) / 0.25, 0, 1)); x -= Math.cos(P.f) * 50 * r; y -= Math.sin(P.f) * 50 * r; }
    }
    p.fvx = (x - p.x) / dt; p.fvy = (y - p.y) / dt; p.z = z;
    p.thU = turnToward(p.thU, face, 30 * dt); p.atkAng = p.thU;
  },
  cut(p, w, P) {
    const C = SHORTDROP.slash, e = P.e, ang = angTo(p, e), z = (e.z || 0) + e.r;
    P.cutDone = true;
    if (!e.dead) this.hit(e, () => p.strike(e, p.atkP * C.mult * p.skillP * P.k, { id: 'SHORTDROP', kb: C.kb, stagger: C.stagger, tier: C.tier, ang }, true));
    FX.slash({ src: p, ang, z: 40, ...slashCols(), ...SLASHES.RISING, r: 140, w: 50, big: true, sweep: 0.05, life: 0.26 });
    FX.cut(e.x, e.y, z, -1.15, 110, 5, { c: '#e8dcff', dark: '#1a0c3a', life: 0.24 });
    FX.bitBurst(e.x, e.y, z, 20, { speed: 260, up: 220, cols: SHADE_BITS });
    Sfx.play('slashHeavy'); Cam.shake(6, 0.2); feel(2);
  },
  end(p, w, P) {
    const e = P.e;
    if (e.pairHeld) this.release(e, P);
    const h = P.hale;
    if (h) { h.pairOn = null; if (!h.dead) { const b = h.rig.b; h.rig.at = undefined; h.rig.quiet(() => { b.dir = b.ang; b.enter('rest', b.ang); }); b.base = { x: h.x, y: h.y }; h.state = 'chase'; h.t = 0; h.move = null; } }
    if (w.dead) return;
    w.rope = null;
    const b = w.rig.b;
    w.rig.quiet(() => { b.dir = b.ang; b.enter('rest', b.ang); });
    b.base = { x: w.x, y: w.y }; b.pp = null;
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const t = P.t, S = SHORTDROP, A = AP.RISING;
    if (t < S.go) return mixPose(base, A.G, smooth(clamp(t / S.go, 0, 1)) * 0.6);
    if (t < S.cut) return mixPose(base, A.G, 0.6 + 0.4 * smooth((t - S.go) / (S.cut - S.go)));
    const k = (t - S.cut) / (S.drop + 0.4 - S.cut);
    return k < 0.12 ? mixPose(A.G, A.S, smooth(k / 0.12)) : k < 0.5 ? mixPose(A.S, A.F, smooth((k - 0.12) / 0.38)) : mixPose(A.F, A.E, smooth(clamp((k - 0.5) / 0.5, 0, 1)));
  },
};
const S_AXE_LEN = () => SHORTDROP.axe.len;

// Twin Fall (Vorn; the user's design): Vorn comes up out of the floor at his back, and they stand back to back with
// their swords raised high; then both turn as they bring them down, so the two swords land side by side, and one giant
// shockwave goes out in front of them, widening as it goes and splitting the floor.
// gap: how far apart their middles stand; rise: Vorn out of the floor; up: both blades up; fall, land: the turn and the
// cut, and the swords in the stones; wave: the shockwave (speed, range, how wide it starts and how it opens).
const TWINFALL = { gap: 62, rise: 0.45, up: 0.95, fall: 1.3, land: 1.44, dur: 2.3,
  wave: { speed: 820, range: 640, w0: 60, spread: 0.34, mult: 8, vorn: 3, kb: 460, stagger: 22, tier: 4 } };
PAIR_POSES.high = pz({ st: stn(13, 0, -2, -1, [-2, -6], [2, 6]), crouch: 2, leanF: -0.12, twist: 0, hR: { f: 4, s: 6, u: 96 }, hL: { f: 5, s: -3, u: 92 }, bYaw: 0, bPitch: 1.45, k: 2.5 });

// Vorn's body while it plays (b.pp gives the phase): out of the floor, all four blades up, then all four down
const TW_FALL_UP = { crouch: 0, lean: -0.12, head: -0.1, shrug: 0.8, hL: { f: 2, s: -3, u: 30 }, vy: 0, vp: 1.4, hR: { f: 2, s: 8, u: 26 }, wy: 0.4, wp: 1.4,
  bR: { f: -2, s: 18, u: 32 }, xy: 0.5, xp: 1.4, bL: { f: -2, s: -18, u: 32 }, yy: -0.5, yp: 1.4 };
const TW_FALL_DOWN = { stand: [[-10, 7], [10, -6]], crouch: 10, lean: 0.4, head: 0.12, shrug: 0, hL: { f: 24, s: -2, u: -16 }, vy: 0, vp: -1.0, hR: { f: 22, s: 4, u: -14 }, wy: 0, wp: -1.0,
  bR: { f: 16, s: 10, u: -6 }, xy: 0.2, xp: -0.6, bL: { f: 16, s: -10, u: -6 }, yy: -0.2, yp: -0.6 };
DM_ACTS.pairFall = { form: 2, name: 'Twin Fall', line: '', loop: 99, pose: T => {
  const q = T.pp || { ph: 'up', k: 1 }, k = q.k, base = { ...DM_ZERO, ...DM_IDLE2 };
  const mix = (A, B, u) => { const o = { ...A }; for (const n in B) { const a = A[n], b = B[n]; if (typeof b === 'number') o[n] = lerp(typeof a === 'number' ? a : 0, b, u); else if (b && b.f !== undefined) o[n] = a && a.f !== undefined ? { f: lerp(a.f, b.f, u), s: lerp(a.s, b.s, u), u: lerp(a.u, b.u, u) } : b; else o[n] = u < 0.5 && a !== undefined ? a : b; } return o; };
  let P;
  if (q.ph === 'rise') P = { ...mix(base, TW_FALL_UP, smooth(clamp((k - 0.5) / 0.5, 0, 1))), sink: 1 - smooth(clamp(k / 0.8, 0, 1)) };
  else if (q.ph === 'up') P = { ...mix(base, TW_FALL_UP, 1), spread: 0.9, flap: Math.sin(T.clock * 7) * 0.1 * k };
  else if (q.ph === 'fall') P = { ...mix(TW_FALL_UP, TW_FALL_DOWN, smooth(k)), spread: lerp(0.9, 1, k) };
  else P = { ...mix(TW_FALL_DOWN, base, smooth(k)), sink: q.sink || 0 };
  P.grow = 1; P.wing = 1; if (P.spread === undefined) P.spread = 0.55;
  return dmBreathe(P, T.clock, 0.3);
} };

// The shockwave: a front of broken floor running out from where the swords landed, widening as it goes; everything it
// passes is hit once, and the floor behind it is cracked and burning.
class PairShock {
  constructor(P, x, y, ang, o) { Object.assign(this, { P, x, y, z: 0, ang, t: 0, d: 0, dead: false, o, got: new Set(), gone: 0, light: [140, 90, 255] }); this.x0 = x; this.y0 = y; this.crackD = 0; }
  half(d) { return this.o.w0 + d * Math.tan(this.o.spread); }
  update(dt) {
    const o = this.o, p = G.player, c = Math.cos(this.ang), s = Math.sin(this.ang);
    this.t += dt;
    if (this.gone) { this.gone += dt; if (this.gone > 0.35) this.dead = true; return; }
    this.d += o.speed * dt * (1 - 0.35 * this.d / o.range);
    this.x = this.x0 + c * this.d; this.y = this.y0 + s * this.d;
    if (this.d > o.range || rayToEdge(this.x0, this.y0, this.ang) < this.d + 10) { this.gone = 0.001; Cam.shake(5, 0.2); }
    const H = this.half(this.d);
    for (const e of G.enemies) {
      if (e.dead || e.hidden || this.got.has(e) || ['corpse', 'dying', 'intro'].includes(e.state)) continue;
      const dx = e.x - this.x0, dy = e.y - this.y0, f = dx * c + dy * s, side = -dx * s + dy * c;
      if (f > this.d + e.r || f < -20 || Math.abs(side) > this.half(Math.max(0, f)) + e.r) continue;
      this.got.add(e);
      p.strike(e, p.atkP * o.mult * p.skillP * this.P.k, { id: 'TWINFALL', kb: o.kb, stagger: o.stagger, tier: o.tier, ang: this.ang }, true);
      const w = this.P.w;
      if (w && !w.dead) landBlow(true, e, w.dmg * o.vorn * this.P.k, w, { ang: this.ang, kb: o.kb, stagger: 0, tier: 2 });
      FX.bitBurst(e.x, e.y, 30, 16, { speed: 260, up: 260, cols: SHADE_BITS }); feel(3, e);
    }
    // the floor behind the front: cracks every so often, fire and dust along it
    while (this.crackD < this.d - 50) {
      this.crackD += 60;
      const q = this.crackD, hw = this.half(q);
      for (const sd of [-0.55, 0, 0.55]) FX.crack(this.x0 + c * q - s * hw * sd, this.y0 + s * q + c * hw * sd, 40);
    }
    for (let i = 0; i < 3; i++) {
      const sd = rand(-1, 1) * H, x = this.x - s * sd, y = this.y + c * sd;
      if (Math.random() < 0.25) FX.flame(x - c * 14, y - s * 14, { h: rand(20, 40), w: rand(7, 10), life: rand(0.35, 0.6), rise: 30 });
      else if (Math.random() < 0.5) FX.dust(x, y, 1, this.ang, { speed: 220, size: 9 });
      // rubble thrown up off the front
      FX.bit(x, y, { z: 6, vx: c * rand(120, 300) + rand(-60, 60), vy: s * rand(120, 300) + rand(-60, 60), vz: rand(200, 420), grav: 900, life: rand(0.4, 0.7), cols: ['#5a5470', '#3a3450', '#8a6cff', '#e8dcff'] });
    }
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), c = Math.cos(this.ang), s = Math.sin(this.ang), k = this.gone ? 1 - this.gone / 0.35 : Math.min(1, this.t * 12), tk = Math.floor(this.t * 24);
    const H = this.half(this.d), ramp = SHADE_RAY, n = Math.ceil(H * 2 / 1.5);
    const at = (sd, back) => { const bend = (sd / H) * (sd / H) * 22 + back; return [this.x0 + c * (this.d - bend) - s * sd, this.y0 + s * (this.d - bend) + c * sd]; };
    // the broken floor just behind the front: a lit band of rubble and light
    for (let i = 0; i <= n; i++) {
      const sd = -H + i * 1.5;
      for (let b = 4; b < 40; b += 3) {
        const r = hash2(i * 7 + b, tk >> 1, 3);
        if (r < 0.35 + b / 60) continue;
        const [x, y] = at(sd, b), [X, Y] = thScr(x, y, 0);
        L.dot(Math.round(X), Math.round(Y), ramp[b < 12 ? 5 : b < 24 ? 4 : 2]);
      }
    }
    // the front: a wall of broken floor and shadow light, jagged, highest in the middle, a white line at its foot
    for (let i = 0; i <= n; i++) {
      const sd = -H + i * 1.5, [fx, fy] = at(sd, 0);
      const r = hash2(i, tk, 9), h = (18 + 56 * (1 - Math.abs(sd / H)) ** 0.6) * (0.5 + 0.65 * r) * k;
      const [X0, Y0] = thScr(fx, fy, 0), [, Y1] = thScr(fx, fy, h), x = Math.round(X0), y0 = Math.round(Y0), y1 = Math.round(Y1);
      for (let y = y1; y <= y0; y++) { const u = (y0 - y) / Math.max(1, y0 - y1); L.dot(x, y, ramp[u > 0.85 ? 2 : u > 0.6 ? 4 : u > 0.25 ? 5 : 6]); L.dot(x + 1, y, ramp[u > 0.85 ? 1 : u > 0.5 ? 3 : 5]); }
      L.dot(x, y0 + 1, ramp[6]); L.dot(x + 1, y0 + 1, ramp[6]); L.dot(x, y0 + 2, ramp[5]);
    }
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const [X, Y] = thScr(this.x, this.y, 24);
    glow(ctx, X / ART_S, Y / ART_S, H * 1.3, '#7c5cff', 0.4 * k);
    ctx.restore();
  }
}

PAIRS.vorn = {
  name: 'Twin Fall', turn: 12,
  start(p, w, P) {
    const S = TWINFALL, a = P.ang;
    // he comes up on the side up the screen; each faces away from the other, across the way they will cut
    const n = Math.sin(a + Math.PI / 2) < 0 ? a + Math.PI / 2 : a - Math.PI / 2;
    const q = { x: p.x + Math.cos(n) * S.gap, y: p.y + Math.sin(n) * S.gap, r: 30 };
    P.n = n; P.meFace = n + Math.PI; P.vFace = n; P.f = a; P.dur = S.dur;
    // (he goes into the floor where he is, and comes up there)
    shadeBurst(w.x, w.y, 12, 60, w.r);
    w.x = w.lx = q.x; w.y = w.ly = q.y; w.kx = w.ky = 0; w.ang = n;
    w.rig.reset(q.x, q.y, n);
    w.state = 'pair'; w.t = 0;
    const b = w.rig.b;
    b.go('pairFall', n); b.pp = { ph: 'rise', k: 0 };
    w.rig.at = undefined;
    Sfx.play('dmRise', 0.6);
    p.thU = P.meFace;
  },
  shadow(w, P) {
    const S = TWINFALL, t = P.t, b = w.rig.b;
    let face = P.vFace;
    if (t < S.rise) b.pp = { ph: 'rise', k: t / S.rise };
    else if (t < S.fall) b.pp = { ph: 'up', k: clamp((t - S.rise) / (S.up - S.rise), 0, 1) };
    else if (t < S.land) { const k = (t - S.fall) / (S.land - S.fall); b.pp = { ph: 'fall', k }; face = P.vFace + angDiff(P.vFace, P.f) * smooth(k); }
    else { b.pp = { ph: 'after', k: clamp((t - S.land - 0.35) / 0.5, 0, 1) }; face = P.f; }
    if (t < S.rise && Math.random() < 0.5) FX.bit(w.x + rand(-22, 22), w.y + rand(-12, 12), { z: rand(0, 40), vz: 90, grav: -40, life: rand(0.3, 0.6), cols: SHADE_BITS });
    w.ang = face; b.dir = face;
    return null;
  },
  step(p, w, P, dt) {
    const S = TWINFALL, t = P.t;
    let face = P.meFace;
    if (t >= S.up - 0.3 && t < S.fall) {
      // the blades up, burning, and the light gathering between them
      const J = p.rig.J, k = clamp((t - S.up + 0.3) / (S.fall - S.up + 0.3), 0, 1);
      if (J) { const bl = hunterBlade(J); for (let j = 0; j < 2; j++) { const q = Math.random(); JobFX.fire(lerp(bl.inner.x, bl.tip.x, q), lerp(bl.inner.y, bl.tip.y, q), rand(12, 24) * (0.5 + k), 5, 0.25, lerp(bl.inner.u, bl.tip.u, q)); } }
      const tip = w.rig.b.tip && w.rig.b.rig.J ? w.rig.b.tip('R') : null;
      if (tip) JobFX.fire(tip.x + rand(-4, 4), tip.y + rand(-4, 4), rand(12, 24) * (0.5 + k), 5, 0.25, tip.u);
      Cam.shake(0.5 + 2 * k, 0.1);
      if (!P.rang && t >= S.up) { P.rang = true; Sfx.play('thSteel'); FX.ring((p.x + w.x) / 2, (p.y + w.y) / 2, 10, 110, PAIR.col, 0.45, 6); }
    }
    if (t >= S.fall) face = P.meFace + angDiff(P.meFace, P.f) * smooth(clamp((t - S.fall) / (S.land - S.fall), 0, 1));
    if (t >= S.land && !P.landed) { P.landed = true; this.land(p, w, P); }
    p.fvx = 0; p.fvy = 0; p.z = 0;
    p.thU = turnToward(p.thU, face, (t >= S.fall ? 40 : 12) * dt); p.atkAng = p.thU;
    // (whichever is nearer the viewer is drawn in front)
    p.dY = 0;
  },
  land(p, w, P) {
    const S = TWINFALL, a = P.f, mx = (p.x + w.x) / 2 + Math.cos(a) * 50, my = (p.y + w.y) / 2 + Math.sin(a) * 50;
    G.projectiles.push(new PairShock(P, mx, my, a, S.wave));
    // two swords in the stones side by side
    for (const o of [p, w]) { const x = o.x + Math.cos(a) * 46, y = o.y + Math.sin(a) * 46; FX.crack(x, y, 70); FX.dust(x, y, 8, a, { speed: 200, size: 9 }); }
    FX.slash({ src: p, ang: a, z: 30, ...SLASHES.HEAVY, r: 140, w: 60, cols: VS.cols, big: true, sweep: 0.04, life: 0.28 });
    FX.ring(mx, my, 20, 160, PAIR.col, 0.4, 8); shadeBurst(mx, my, 24, 100, 30);
    Sfx.play('slashHeavy'); Sfx.play('dmCrack'); Sfx.play('tfQuake'); Cam.shake(14, 0.45); Cam.punch && Cam.punch(0.04); feel(3);
  },
  end(p, w, P) {
    if (w.dead) return;
    const b = w.rig.b;
    b.pp = null; b.go('rest2', w.ang); b.base = { x: w.x, y: w.y };
    w.state = 'chase'; w.t = 0; w.move = null;
  },
  pose(p, P, base) {
    const t = P.t, S = TWINFALL, H = AP.HEAVY;
    if (t < S.rise) return mixPose(base, PAIR_POSES.high, smooth(t / S.rise) * 0.3);
    if (t < S.fall) return mixPose(base, PAIR_POSES.high, 0.3 + 0.7 * smooth(clamp((t - S.rise) / (S.up - S.rise), 0, 1)));
    if (t < S.land) return mixPose(PAIR_POSES.high, H.S, smooth((t - S.fall) / (S.land - S.fall)));
    const k = (t - S.land) / (S.dur - S.land);
    return k < 0.3 ? mixPose(H.S, H.F, smooth(k / 0.3)) : mixPose(H.F, H.E || base, smooth((k - 0.3) / 0.7));
  },
};

// ---------------------------------------------------------------- Rourke's gift

// The first time he is beaten (the user, 2026-12-07): instead of coming apart where he knelt, he gets up without his
// guns, walks over to the hunter and holds out his hand; two wisps twined round each other, his violet and the
// hunter's pale blue, rise off his palm and float over into the hunter's chest. Pair skills are his from then on.
// Only then does Rourke laugh once more and come apart into smoke.
Object.assign(RK_ACTS, {
  giftRise: {
    name: 'Getting up, empty-handed', mood: 'mad', dur: 1.3, gR: 'none', gL: 'none',
    keys: [
      { t: 0, p: { ...RK_KNEEL, head: -0.06 } },
      { t: 0.4, p: { crouch: 14, lean: 0.4, head: 0.1, legs: [[9, 7, 0], [-6, -6, 3]] } },
      { t: 0.9, p: { ...RK_IDLE, crouch: 3, lean: 0.1, head: 0.04, shrug: 0.4, legs: [[3, 7, 0], [-2, -6, 0]] } },
      { t: 1.1, p: { legs: null, shrug: 0 } },
      { t: 1.3, p: { ...RK_IDLE } },
    ],
  },
  giftWalk: { name: 'Walking over', loop: 4, go: 125, mood: 'mad', gR: 'none', gL: 'none', pose: T => rkWalk(T) },
  giftGive: {
    name: 'Holding it out', mood: 'mad', dur: 9, gR: 'none', gL: 'none', straight: 0.6,
    keys: [
      { t: 0, p: { ...RK_IDLE } },
      // his right hand comes up and out, palm up, and stays there
      { t: 0.6, p: { hR: { f: 19, s: 8, u: -3 }, lean: 0.14, head: 0.1, shrug: 0.2, twist: -0.12 } },
      { t: 1.2, p: { hR: { f: 20, s: 7, u: -1 }, head: 0.06 } },
      { t: 3.4, p: { hR: { f: 20, s: 7, u: -1 }, head: -0.04, shrug: 0.4 }, mood: 'cackle' },
      // let go of, the hand comes back down
      { t: 4.2, p: { ...RK_IDLE, head: 0.04, shrug: 0.3 }, mood: 'mad' },
      { t: 9, p: { ...RK_IDLE } },
    ],
  },
});

// The gift in the air: rises off his palm, hangs a moment, then floats along an arc into the hunter's chest.
class PairGift {
  constructor(from, rise, fly) { Object.assign(this, { from, rise, fly, t: 0, x: from.x, y: from.y, z: 0, u: from.u, dead: false, done: false, trail: [], light: [150, 120, 255] }); }
  update(dt) {
    const p = G.player, f = this.from;
    this.t += dt;
    let x, y, u;
    if (this.t < this.rise) { const k = smooth(this.t / this.rise); x = f.x; y = f.y; u = f.u + 26 * k; }
    else {
      const k = smooth(clamp((this.t - this.rise) / this.fly, 0, 1)), to = { x: p.x, y: p.y, u: 46 };
      x = lerp(f.x, to.x, k); y = lerp(f.y, to.y, k); u = lerp(f.u + 26, to.u, k) + Math.sin(k * Math.PI) * 40;
      if (k >= 1 && !this.done) {
        this.done = true; this.dead = true;
        FX.ring(p.x, p.y, 10, 130, PAIR.col, 0.5, 8); FX.ring(p.x, p.y, 8, 90, '#cfeaff', 0.4, 5);
        FX.burst(p.x, p.y, 22, '#e4d8ff', { z: 46, speed: 260 });
        Sfx.play('crown'); Sfx.play('pairGift'); Cam.shake(4, 0.2);
      }
    }
    this.x = x; this.y = y; this.u = u;
    this.trail.unshift({ x, y, u, a: this.t * 9 }); if (this.trail.length > 14) this.trail.pop();
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), cols = [['#3a1470', '#8a6cff', '#e4d8ff'], ['#1a3a70', '#7fc4ff', '#e8f6ff']].map(c => c.map(PK));
    // two wisps going round each other, each with a fading tail
    this.trail.forEach((q, i) => {
      for (let s = 0; s < 2; s++) {
        const a = q.a + s * Math.PI, [X, Y] = thScr(q.x + Math.cos(a) * 9, q.y + Math.sin(a) * 4, q.u + Math.sin(a) * 6), r = Math.max(0, 3.2 - i * 0.24), C = cols[s];
        if (i > 0 && hash2(i, s + Math.floor(this.t * 20), 7) < i / 16) continue;
        for (let dy = -Math.ceil(r); dy <= r; dy++) for (let dx = -Math.ceil(r); dx <= r; dx++) { const d = Math.hypot(dx, dy) / (r + 0.01); if (d <= 1) L.dot(Math.round(X + dx), Math.round(Y + dy), C[i === 0 ? (d < 0.5 ? 2 : 1) : d < 0.4 ? 1 : 0]); }
      }
    });
    L.end();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const [X, Y] = thScr(this.x, this.y, this.u);
    glow(ctx, X / ART_S, Y / ART_S, 34, '#8a6cff', 0.5); glow(ctx, X / ART_S, Y / ART_S, 16, '#cfeaff', 0.5);
    ctx.restore();
  }
}

{
  const dying0 = Rourke.prototype.updateDying;
  Rourke.prototype.updateDying = function (dt) {
    const B = this.body, p = G.player;
    if (this.gift === undefined) this.gift = !pairUnlocked() && !G.lab && !G.watch && !G.trial && !!p ? { ph: 'kneel', t: 0 } : null;
    if (!this.gift) return dying0.call(this, dt);
    const g = this.gift;
    g.t += dt;
    const next = (ph, act) => { g.ph = ph; g.t = 0; if (act) B.go(act, angTo(B, p)); };
    if (g.ph === 'kneel') { if (B.t >= 5.85) next('rise', 'giftRise'); return; }
    if (g.ph === 'rise') { if (g.t >= 1.3) next('walk', 'giftWalk'); return; }
    if (g.ph === 'walk') {
      B.dir = turnToward(B.dir, angTo(B, p), 4 * dt);
      if (dist(B, p) < 115 || g.t > 3.5) next('give', 'giftGive');
      return;
    }
    if (g.ph === 'give') {
      if (g.t >= 0.95 && !g.orb) { const h = B.rig.J && B.rig.J.aR ? B.rig.J.aR[2] : { x: B.x, y: B.y, u: 50 }; g.orb = new PairGift({ x: h.x, y: h.y, u: h.u + 4 }, 0.9, 1.6); G.projectiles.push(g.orb); Sfx.play('rkCock'); }
      if (g.orb && g.orb.done) next('after');
      return;
    }
    // he laughs, once more, and comes apart into smoke
    if (g.t >= 0.5 && !g.laugh) { g.laugh = true; Sfx.play('rkLaugh', 1); }
    if (g.t >= 1.3 && !g.fade) { g.fade = true; Sfx.play('rkFade'); }
    B.alpha = 1 - smooth(clamp((g.t - 1.4) / 1.9, 0, 1));
    this.r = RK_FIGHT.r * B.alpha;
    if (B.alpha < 0.95 && Math.random() < dt * 30 && B.rig.J) { const J = B.rig.J; B.fx.puff(J.O.x + rand(-14, 14), J.O.y + rand(-8, 8), J.O.u + rand(-30, 40), rand(-20, 20), rand(-20, 20), 14, 6, 0.8); }
    if (B.alpha <= 0.02 && this.once('gone')) this.rig = { J: B.rig.J, time: 0, flinch() {} };
    if (g.t < 4) return;
    this.state = 'corpse'; this.r = 0;
    Stage.letterbox(false);
    examPassed();
  };
}
