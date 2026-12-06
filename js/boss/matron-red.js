'use strict';
// Red Matron Silk: Matron Silk in the Red Hollow (world/red.js; what she gains: docs/plan/SPOILERS-red-gates.md).
// Everything she had, a rank harder, and:
//  - when the veil comes off (her third act), the skin she tears out of stays standing where she was, and goes on
//    stabbing at whoever comes near it with its two front legs until it is cut down. Its eyes are lit: it is not the
//    empty dress of her third act, whose eyes are dark and whose stab never comes;
//  - her thread runs along her own silk: while she gathers it, every web strand that touches her is marked, and
//    standing on any of them when it flies is as good as being on its line;
//  - each time she goes up out of sight, two sacs come down out of the dark near the hunter, each over its own small
//    shadow, and what is in them comes out.
// Matron's own file calls into this one only when this.red is set, so a normal fight is exactly as it was.

// skin: how many blows cut it down (a finisher or a skill is three), how often it stabs, its warning and when its aim
// locks, how far its legs reach, the size and weight of a stab, and how near the hunter has to be for it to bother.
// taut: how near her a strand has to be to count as hers, and how far apart two knots can be and still be one strand.
// eggs: how many, how far from the hunter, the warning, the size and weight of the landing, and what comes out.
const MAT_RED = {
  skin: { blows: 16, every: [2.1, 3], tell: 0.95, lock: 0.3, reach: [95, 240], r: 70, dmg: 18, near: 360 },
  taut: { near: 120, link: 1.35 },
  eggs: { n: 2, off: [140, 260], wait: 1.35, r: 74, dmg: 16, brood: 2, most: 9 },
  tint: { color: '#ff2a3a', a: 0.12 },
};

// The skin she tore out of. A thing in the room with its own copy of her skeleton: it stands, turns slowly to the
// hunter, and drives a front leg into the floor where he is.
class MatSkin {
  constructor(b) {
    Object.assign(this, { b, x: b.x, y: b.y, z: 0, r: 56, ang: b.ang, thing: true, team: 'foe', state: 'stand', t: 0, T: 1, cd: 1.6, spot: null, locked: false, side: 1, blows: MAT_RED.skin.blows, hurtT: 0, gone: false, lit: {}, spr: {} });
    this.rig = KITS.matron.rig(this.x, this.y, this.ang);
    this.rig.onStep = () => {};
  }
  target() { return G.player; }
  update(dt) {
    const b = this.b, P = this.target(), S = MAT_RED.skin;
    this.t += dt; this.hurtT -= dt;
    if (b.hp <= 0 || b.dead || b.state === 'dying' || b.state === 'corpse') { this.tear(false); return; }
    const busy = b.staged || !P || P.dead;
    if (this.state === 'stand') {
      if (P && !P.dead) this.ang = turnToward(this.ang, angTo(this, P), 1.4 * dt);
      this.cd -= dt;
      if (!busy && this.cd <= 0 && dist(this, P) < S.near) {
        this.state = 'tell'; this.t = 0; this.T = S.tell; this.locked = false; this.side = -this.side;
        Sfx.play('matHiss');
      }
    } else if (this.state === 'tell') {
      if (busy) { this.state = 'stand'; this.cd = 1; this.spot = null; }
      else {
        if (!this.locked) {
          const a = angTo(this, P), d = clamp(dist(this, P), S.reach[0], S.reach[1]);
          this.ang = turnToward(this.ang, a, 5 * dt);
          this.spot = Shape.circle(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, S.r);
          if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); }
        }
        if (this.t >= this.T) this.stab();
      }
    } else if (this.state === 'stab' && this.t > 0.45) { this.state = 'stand'; this.cd = rand(...S.every); this.spot = null; this.planted = null; }
    this.animate(dt);
  }
  stab() {
    const b = this.b, c = this.spot;
    for (const t of hostilesOf('foe')) if (!t.dead && Shape.hits(c, t)) t.takeHit(MAT_RED.skin.dmg * b.dmgMult, { x: this.x, y: this.y, r: 1, isBoss: true, onPerfectDodged: o => b.onPerfectDodged(o) }, { ang: angTo(this, t) });
    Sfx.play('matStab', 0); Cam.shake(6, 0.18);
    FX.crack(c.x, c.y, 56, 1.2); FX.dust(c.x, c.y, 8, null, { speed: 220, size: 9 });
    FX.bitBurst(c.x, c.y, 4, 12, { speed: 260, up: 320, life: 0.7, cols: ['#e0d0dc', '#7e6a84', '#3a2c44'] });
    FX.cut(c.x, c.y, 60, -Math.PI / 2, 130, 3.4, { c: MAT_COLS.pale, dark: MAT_COLS.dark, life: 0.16 });
    this.planted = [c.x, c.y];
    this.state = 'stab'; this.t = 0;
  }
  // a blow of the hunter's: a light attack is one, a finisher or a skill three
  struck(shape, whole) {
    if (this.gone || !Shape.hits(shape, this)) return;
    this.blows -= whole ? 3 : 1; this.hurtT = 0.16;
    Sfx.play('webCut', 1);
    FX.bitBurst(this.x, this.y, 60, 8, { speed: 220, up: 200, cols: SILK_BITS });
    if (this.blows <= 0) this.tear(true);
  }
  tear(cut) {
    if (this.gone) return;
    this.gone = true;
    if (cut && this.b.hp > 0) G.run.skinCut = true;
    FX.bitBurst(this.x, this.y, 60, 44, { speed: 340, up: 320, life: 1, cols: SILK_BITS });
    FX.bitBurst(this.x, this.y, 50, 18, { speed: 260, up: 260, life: 0.8, cols: ['#ffd4e4', '#ff5c96', '#3a0a1e'] });
    FX.ring(this.x, this.y, 20, 150, '#e6dcf0', 0.4, 8); FX.dust(this.x, this.y, 14, null, { speed: 220, size: 12 });
    Sfx.play('matTear'); Sfx.play('webCut', 2);
  }
  // Where a spot on the floor is, measured from its body (as Matron.reachFor)
  reachFor(x, y, u = 3) {
    const J = this.rig.J;
    if (!J) return [58, 0, -30];
    const v = { x: x - J.O.x, y: y - J.O.y, u: u - J.O.u }, on = w => (v.x * w.x + v.y * w.y + v.u * w.u) * ART_S;
    return [on(J.bF), on(J.bS), on(J.bU)];
  }
  animate(dt) {
    const R = this.rig, n = R.time, leg = this.side > 0 ? 0 : 4;
    R.x = this.x; R.y = this.y; R.z = 0; R.vx = 0; R.vy = 0; R.ang = this.ang;
    let p;
    if (this.state === 'tell') {
      // the leg it will use comes up and back, trembling once its aim is set
      const k = clamp(this.t / this.T, 0, 1), tr = this.locked ? Math.sin(n * 70) * 4 : 0;
      p = { tip: 0.3 + k * 0.1, fwd: -6, crouch: 0, jaw: 0.6, palp: 0, a: 1, abd: -0.2, hold: { [leg]: [34, (leg ? -1 : 1) * 30, 60 + tr] }, k: 1.5 };
    } else if (this.state === 'stab') {
      p = { tip: -0.16, fwd: 12, crouch: 7, jaw: 0.6, palp: 0, a: 1, abd: 0.3, hold: this.planted ? { [leg]: this.reachFor(...this.planted) } : null, k: 5 };
    } else p = { tip: 0.42 + Math.sin(n * 0.7) * 0.02, fwd: -6, crouch: -3, jaw: 0.5, palp: 0, a: 1, k: 1.2 };
    if (this.hurtT > 0) p.tip -= 0.06;
    R.t = R.pose(p);
    R.update(dt);
  }
  drawMark(ctx) { if (!this.gone && this.state === 'tell' && this.spot) Shape.draw(ctx, this.spot, clamp(this.t / this.T, 0, 1)); }
  drawGround() {}
  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ ? this.rig.lerpJ(alpha) : this.rig.J;
    if (!J || this.gone) return;
    pixMon(ctx, J, G.settings.style, KITS.matron, {
      rig: this.rig, m: { lit: 2, bare: false, full: 1, legR: false, legL: false, spin: false, dark: false },
      tint: this.hurtT > 0 ? { color: '#ffffff', a: 0.3 } : { color: '#e8a0b4', a: 0.36 },
      // (its eyes are lit, dimly: the empty dress's are dark)
      eyeBright: 0.6,
      cue: ['skin', this.state, this.locked ? 1 : 0, this.hurtT > 0 ? 1 : 0, Math.floor(this.t * 8) % 4].join(),
      fast: true,
    });
  }
}

const MatRed = {
  init(b) {
    b.red = true;
    b.maxHp = b.hp = Math.round(MATRON.hp * RED.bossHp);
    b.barName = 'MATRON SILK, THE RED NEST';
  },
  might: b => (b.red ? RED.bossDmg : 1),
  tint: b => (b.red ? MAT_RED.tint : null),
  light: () => [255, 70, 96],

  // the veil comes off: what she leaves of it stays
  moult(b) {
    if (!b.red || b.skin) return;
    const s = b.skin = new MatSkin(b);
    // (a step to one side of her, so the two of them are never one target)
    const a = b.ang + Math.PI / 2 * pick([-1, 1]), q = { x: b.x + Math.cos(a) * 150, y: b.y + Math.sin(a) * 150, r: 60 };
    pitClamp(q, 30);
    s.x = q.x; s.y = q.y; s.rig.reset(s.x, s.y, s.ang); s.rig.update(STEP);
    G.room.things.push(s);
    FX.bitBurst(s.x, s.y, 60, 30, { speed: 300, up: 260, life: 0.9, cols: SILK_BITS });
    FX.ring(s.x, s.y, 20, 160, '#ff6a8a', 0.5, 8);
  },
  // a blow of the hunter's that lands near the skin (player/kit.js strikeRoom)
  struck(b, shape, whole) { if (b.skin && !b.skin.gone) b.skin.struck(shape, whole); },

  // Every web knot that touches her, and every knot along the strands from those
  strands(b) {
    const w = Web.w, T = MAT_RED.taut;
    if (!w) return [];
    const ks = w.knots.filter(k => !k.cut && k.k > 0.5), seen = new Set(), todo = ks.filter(k => Math.hypot(k.x - b.x, k.y - b.y) < b.r + T.near);
    todo.forEach(k => seen.add(k));
    while (todo.length) {
      const k = todo.pop();
      for (const o of ks) if (!seen.has(o) && Math.hypot(o.x - k.x, o.y - k.y) < WEB.gap * T.link) { seen.add(o); todo.push(o); }
    }
    return [...seen];
  },
  // Her thread missed him: if he stands on a strand that runs to her, it finds him along it
  taut(b, dmg) {
    const P = G.player;
    if (!b.red || P.dead || (P.z || 0) > 20) return false;
    const on = MatRed.strands(b).some(k => Shape.hits(Shape.circle(k.x, k.y, k.r), P));
    if (!on) return false;
    const r = P.takeHit(dmg * b.dmgMult, b, { ang: angTo(b, P), down: false });
    if (r !== 'hit') return false;
    FX.ring(P.x, P.y, 10, 90, '#ff8ab0', 0.35, 7);
    G.run.taut = (G.run.taut || 0) + 1;
    return true;
  },

  // She has gone up out of sight: sacs come down near him
  eggs(b) {
    if (!b.red || b.egged) return;
    b.egged = true;
    const E = MAT_RED.eggs, P = G.player, a0 = rand(TAU);
    for (let i = 0; i < E.n; i++) {
      const a = a0 + i * TAU / E.n + rand(-0.4, 0.4), d = rand(...E.off), q = { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, r: E.r };
      pitClamp(q, 20);
      G.projectiles.push(MatRed.sac(b, q.x, q.y, E.wait + i * 0.25));
    }
  },
  sac(b, x, y, wait) {
    const E = MAT_RED.eggs;
    return new Stray(b, x, y, {
      r: E.r, wait, stay: 0.1,
      // its own small shadow, growing as it comes down out of the dark
      mark: (g, q) => {
        const k = clamp(q.t / q.wait, 0, 1);
        Shape.draw(g, Shape.circle(q.x, q.y, q.r), k);
        const L = PixLayer.begin(g), X = scrX(q.x, q.y) * ART_S, Y = scrY(q.x, q.y) * ART_S, r = lerp(8, 26, k * k) * ART_S;
        L.oval(X, Y, r, r * TILT, packRGB(8, 2, 12, 120 + Math.round(k * 100)));
        L.end();
      },
      land: q => {
        q.strike(E.dmg * b.dmgMult, 160);
        FX.bitBurst(q.x, q.y, 20, 26, { speed: 320, up: 240, life: 0.8, cols: MAT_COLS.gore });
        FX.bitBurst(q.x, q.y, 14, 12, { speed: 220, up: 200, cols: SILK_BITS });
        FX.ring(q.x, q.y, 10, q.r * 1.1, MAT_COLS.edge, 0.35, 8);
        Sfx.play('sacBurst'); Cam.shake(6, 0.2);
        for (let i = 0; i < E.brood && G.enemies.length < E.most; i++) {
          const a = rand(TAU), w = spawnWolf('spiderling', q.x + Math.cos(a) * 30, q.y + Math.sin(a) * 30, 'foe');
          w.z = 20;
        }
      },
      // the sac itself, let down on a thread in its last moment
      paint: (g, q) => {
        if (q.done) return;
        const k = clamp((q.t - q.wait + 0.5) / 0.5, 0, 1);
        if (k <= 0) return;
        const L = PixLayer.begin(g), X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y, 520 * (1 - k * k) + 14) * ART_S);
        for (let y = Y - 400; y < Y - 9; y++) L.dot(X, y, packRGB(220, 206, 230, 150));
        L.oval(X, Y, 8, 10, packRGB(28, 16, 34)); L.oval(X, Y, 7, 9, packRGB(76, 52, 80));
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) L.oval(X + i * 3, Y + j * 4, 1.6, 1.6, packRGB(200, 60, 120));
        L.dot(X - 3, Y - 5, packRGB(255, 212, 228));
        L.end();
      },
    });
  },

  drawGround(ctx, b) {
    // while her thread gathers: the strands that run to her
    if (b.state === 'pull' && b.red) {
      const k = clamp(b.t / b.T, 0, 1);
      for (const q of MatRed.strands(b)) Shape.draw(ctx, Shape.circle(q.x, q.y, q.r * 0.8), k, '255,110,150');
    }
    if (b.skin && !b.skin.gone) b.skin.drawMark(ctx);
  },
};


// ---------------------------------------------------------------- her moves, done the Red way (v0.41.0)
// The Red Nest's acts are her own acts with most of her moves swapped for their Red versions (MAT_RED_SWAP), plus
// sets that bring in her three Red-only moves. Each Red version keeps her skeleton and her poses, and comes out
// differently: a second stab where he is heading, strands that cross on him, a second thread, a second dart, the cage
// turned inside out, venom in a ring. Every blow lands inside a mark that was down before it (see the notes on each).
//
// stitch: Backstitch (her stabs, doubled). Each beat one leg comes down on him and the other where he is going (lead:
//   seconds of his running; side: how far aside it goes if he is standing still). Long, short, long, short; the last
//   beat both legs on him, big. tells: first, long, short, last.
// cross: Cat's Cradle (her three strands). Two at once from either side of her, crossing on him; then one down the middle.
// pull: Second Thread: a thread that misses is thrown again from where she stands (tell); one that catches reels him
//   in to a cage, not a bite.
// dart: Double Dart: the blue dart, and a second one back at him (tell).
// press: Inside Out (her cage). First she drops her belly on the floor (disc), then the needles go into the ring round
//   it (band). Under her is no longer safe; the ring is.
// ring: Venom Ring: gobs thrown at once round where he stands (n by act, at d), landing one after another round the
//   ring (every), then one in the middle (late).
// wheel: The Spindle (new). All eight legs, one after another round her, in a turning wheel (d: how far out, every:
//   between legs, first: the first leg's warning). In under her is safe.
// nest: Nest Ring (new). She runs a ring of silk round him (R), it snaps (band r0..r), and she leaps into the middle (disc).
// larder: The Larder Swings (new). Three of her wrapped kills swing down on threads, along three lanes that cross
//   where he stood, one after another (at), each with its whole lane marked from the start.
const MAT_RV = {
  stitch: { tell: 0.8, long: 0.75, short: 0.5, last: 1.0, lock: 0.3, n: [3, 4, 5], reach: [95, 250], lead: 0.55, side: 130, off: [110, 200], r: 62, rBig: 104, dmg: 16, dmgBig: 24, step: 300, plant: 0.45, rec: 0.9 },
  cross: { tell: 1.12, mid: 0.85, lock: 0.36, flank: 95, w: 66, dmg: 15, rec: 0.85 },
  pull: { tell: 0.75 },
  dart: { tell: 0.62 },
  press: { tell: 1.3, lock: 0.42, r: 165, dmg: 22, then: 1.2, r1: 290, dmgRing: 26, rec: 1.25 },
  ring: { tell: 0.8, n: [4, 5, 5], d: 200, r: 80, fly: 1.25, every: 0.1, late: 0.45, rec: 1.3 },
  wheel: { first: 1.1, every: 0.16, d: 200, r: 78, dmg: 18, rec: 1.0 },
  nest: { R: 250, r0: 200, r: 300, hole: 150, run: 0.45, round: 1.45, snap: 2.15, leap: 2.45, land: 3.0, dmg: 20, dmgLand: 24, rec: 1.0 },
  larder: { at: [1.3, 1.7, 2.1], w: 96, dmg: 18, swing: 0.32, rec: 0.9 },
};
// which of her moves come out their Red way in the Red Nest's acts
const MAT_RED_SWAP = { stabs: 'rStitch', spit3: 'rSpit', pull: 'rPull', lunge: 'rLunge', cage: 'rCage', venom: 'rVenom' };
const MAT_RED_NEW = [
  [['rWheel'], ['rNest'], ['rLarder'], ['rSpit', 'rWheel'], ['rLarder', 'rStitch']],
  [['rLarder', 'rLunge'], ['rWheel', 'rStitch'], ['rNest', 'rVenom'], ['rLarder', 'rCage'], ['rNest', 'rPull']],
  [['rNest', 'rLunge'], ['dress', 'rWheel'], ['rLarder', 'bite'], ['rWheel', 'rCage'], ['rNest', 'rStitch'], ['rLarder', 'dress']],
];
const MAT_RED_ACTS = MATRON.acts.map((A, i) => ({ ...A, sets: A.sets.map(s => s.map(m => MAT_RED_SWAP[m] || m)).concat(MAT_RED_NEW[i]) }));
const MAT_RED_MOVES = ['rStitch', 'rSpit', 'rPull', 'rLunge', 'rCage', 'rVenom', 'rWheel', 'rNest', 'rLarder'];
const MAT_RED_STATES = ['rStitch', 'rSpit', 'rCage', 'rVenom', 'rWheel', 'rNest', 'rLarder'];
Object.assign(RANGES.matron, { rStitch: 'close', rSpit: 'far', rPull: 'far', rLunge: 'mid', rCage: 'close', rVenom: 'mid', rWheel: 'close:12', rNest: 'mid:16', rLarder: 'any:18' });

// A wrapped kill of hers, swinging down on its thread along a lane and up the other side. Only to look at: the lane hits.
class LarderSwing {
  constructor(b, L, at) { Object.assign(this, { owner: b, team: 'foe', L, at, t: 0, x: L.x, y: L.y, z: 300, dead: false, light: [255, 120, 160], seed: Math.floor(rand(99)) }); }
  update(dt) {
    const b = this.owner, V = MAT_RV.larder;
    if (b.state !== 'rLarder' || b.hp <= 0) { this.dead = true; return; }
    this.t += dt;
    const u = (b.t - this.at + V.swing) / (V.swing * 2), L = this.L, d = L.len * clamp(u, 0, 1);
    this.x = L.x + Math.cos(L.ang) * d; this.y = L.y + Math.sin(L.ang) * d;
    // (lowest in the middle of its swing, high at either wall)
    this.z = 40 + 260 * Math.pow(Math.abs(clamp(u, 0, 1) * 2 - 1), 2);
    this.on = u > 0 && u < 1;
    if (u > 1.2) this.dead = true;
  }
  draw(ctx) {
    if (!this.on) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S);
    const out = packRGB(40, 26, 48), wrap = packRGB(214, 204, 226), pale = packRGB(246, 240, 250), shade = packRGB(130, 112, 148), blood = packRGB(150, 24, 70);
    for (let y = Y - 360; y < Y - 12; y++) L.dot(X, y, packRGB(220, 206, 230, 150));
    L.oval(X, Y, 8, 13, out); L.oval(X, Y, 7, 12, shade); L.oval(X - 1, Y - 1, 5, 10, wrap);
    for (let i = -2; i <= 2; i++) L.row(X - 6 + Math.abs(i), Y + i * 4 + ((this.seed + i) & 1), 12 - Math.abs(i) * 2, i % 2 ? pale : shade);
    L.dot(X + 3, Y + 6, blood); L.dot(X + 2, Y + 7, blood);
    L.end();
  }
}

Object.assign(MatRed, {
  // a mark: its shape, when it turns solid (before that it is a faint outline), and when it lands
  mark(s, at, from = 0) { return { s, at, from, done: false }; },
  // Her Red moves start here. false: a move of her own, as it always was
  begin(b, m) {
    if (b.rv === 'rPull' && m === 'bite' && b.state === 'reel') { b.rv = null; b.begin('cage'); return true; }   // (Second Thread: reeled in to the cage)
    b.rv = null; b.rnext = null; b.rmarks = [];
    if (!MAT_RED_MOVES.includes(m) && m !== 'rPull2' && m !== 'rLunge2') return false;
    const spin = b.parts.spin.broken, V = MAT_RV;
    // (what she can't do without her spinnerets, or her legs)
    if (spin && ['rSpit', 'rPull', 'rNest', 'rLarder'].includes(m)) m = 'rStitch';
    if (m === 'rStitch' && !b.legs()) { b.begin('bite'); return true; }
    b.n = 0; b.N = 1; b.locked = false; b.next = null; b.planted = {}; b.shapes = [];
    switch (m) {
      case 'rPull': b.begin('pull'); b.rv = 'rPull'; b.rnext = 'rPull2'; return true;
      case 'rPull2': b.begin('pull'); b.T = V.pull.tell; b.rv = 'rPull'; return true;
      case 'rLunge': b.begin('lunge'); b.rnext = 'rLunge2'; return true;
      case 'rLunge2': b.begin('lunge'); b.T = V.dart.tell; return true;
      case 'rStitch': b.go(m); b.N = Math.max(2, V.stitch.n[b.act - 1] - (2 - b.legs())); b.T = V.stitch.tell; b.rside = pick([-1, 1]); Sfx.play('matHiss'); MatRed.stitchAim(b); return true;
      case 'rSpit': b.go(m); b.ph = 0; b.T = V.cross.tell; Sfx.play('matGather'); MatRed.crossAim(b); return true;
      case 'rCage': b.go(m); b.ph = 0; b.T = V.press.tell; Sfx.play('matRustle'); Sfx.play('matHiss'); MatRed.pressAim(b); return true;
      case 'rVenom': b.go(m); b.T = V.ring.tell; b.N = V.ring.n[b.act - 1]; Sfx.play('matGather'); return true;
      case 'rWheel': {
        b.go(m); b.T = V.wheel.first; Sfx.play('matRustle');
        const W = V.wheel, R = b.rig, a = angTo(b, b.target()), dir = pick([-1, 1]);
        // every leg she has, starting with the one nearest him, round her in one direction
        const legs = R.angs.map((q, i) => ({ i, a: b.ang + q })).filter(e => !(e.i === 0 && b.parts.legR.broken) && !(e.i === 4 && b.parts.legL.broken));
        const first = legs.reduce((p, q) => (Math.abs(angDiff(a, q.a)) < Math.abs(angDiff(a, p.a)) ? q : p));
        legs.forEach(e => { e.o = modp(dir * angDiff(first.a, e.a), TAU); });
        legs.sort((p, q) => p.o - q.o);
        b.rmarks = legs.map((e, j) => Object.assign(MatRed.mark(b.grow(Shape.circle(b.x + Math.cos(e.a) * W.d, b.y + Math.sin(e.a) * W.d, W.r)), W.first + j * W.every), { leg: e.i }));
        return true;
      }
      case 'rNest': {
        b.go(m); const N = V.nest, q = b.target(), C = { x: q.x, y: q.y, r: N.r + 10 };
        pitClamp(C);
        const a0 = angTo(C, b);
        b.nest = { C, a0, dir: pick([-1, 1]), from: { x: b.x, y: b.y }, laid: 0, knots: [] };
        b.T = N.land;
        b.rmarks = [MatRed.mark(Shape.band(C.x, C.y, 0, TAU, N.r0, N.r), N.snap), MatRed.mark(Shape.circle(C.x, C.y, N.hole), N.land, N.snap)];
        Sfx.play('matSkitter'); return true;
      }
      case 'rLarder': {
        b.go(m); const V2 = V.larder, q = b.target(), a0 = angTo(b, q) + Math.PI / 2, dir = pick([-1, 1]), P0 = { x: q.x, y: q.y, r: 10 };
        pitClamp(P0, 30);
        b.T = V2.at[V2.at.length - 1];
        b.rmarks = V2.at.map((at, j) => {
          const ang = a0 + dir * j * Math.PI / 3, back = pitRay(P0.x, P0.y, ang + Math.PI, 10), x = P0.x - Math.cos(ang) * back, y = P0.y - Math.sin(ang) * back;
          const L = Shape.lane(x, y, ang, back + pitRay(P0.x, P0.y, ang, 10), V2.w);
          G.projectiles.push(new LarderSwing(b, L, at));
          return MatRed.mark(L, at);
        });
        Sfx.play('matGather'); Sfx.play('matThread'); return true;
      }
    }
    return false;
  },
  // At the end of one of her moves: the second half of a Red one, if it has one
  chain(b) {
    const m = b.rnext;
    if (!m || b.hp <= 0) return false;
    b.rnext = null;
    b.begin(m);
    return true;
  },
  greed: b => (b.act === 3 ? ['bite', 'rStitch', 'rCage'] : ['rStitch', 'rCage']),

  // Backstitch: one spot on him, one where he is going (or to one side of him)
  stitchAim(b) {
    const S = MAT_RV.stitch, q = b.target(), a = angTo(b, q), d = clamp(dist(b, q), S.reach[0], S.reach[1]);
    const A = { x: b.x + Math.cos(a) * d, y: b.y + Math.sin(a) * d }, big = b.n === b.N - 1 && b.legs() === 2;
    b.aim = a;
    if (big) { b.rmarks = [MatRed.mark(b.grow(Shape.circle(A.x, A.y, S.rBig)), b.T)]; return; }
    const v = Math.hypot(b.rvx || 0, b.rvy || 0), dir = v > 60 ? Math.atan2(b.rvy, b.rvx) : a + Math.PI / 2 * b.rside, off = v > 60 ? clamp(v * S.lead, ...S.off) : S.side;
    const B = { x: A.x + Math.cos(dir) * off, y: A.y + Math.sin(dir) * off, r: S.r };
    pitClamp(B, 10);
    b.rmarks = [MatRed.mark(b.grow(Shape.circle(A.x, A.y, S.r)), b.T)];
    if (b.legs() === 2) b.rmarks.push(MatRed.mark(b.grow(Shape.circle(B.x, B.y, S.r)), b.T));
  },
  // Cat's Cradle: two strands from her flanks crossing on him; then the middle one
  crossAim(b) {
    const C = MAT_RV.cross, q = b.target(), a = angTo(b, q), strand = (x, y, ang) => { const w = pitRay(x, y, ang, 0); return b.grow(Shape.lane(x, y, ang, Math.max(120, w), C.w), w); };
    b.aim = a;
    const mid = strand(b.x + Math.cos(a) * 60, b.y + Math.sin(a) * 60, a);
    if (b.ph === 0) {
      b.rmarks = [-1, 1].map(s => { const x = b.x + Math.cos(a) * 30 - Math.sin(a) * s * C.flank, y = b.y + Math.sin(a) * 30 + Math.cos(a) * s * C.flank; return MatRed.mark(strand(x, y, Math.atan2(q.y - y, q.x - x)), b.T); });
      b.rmarks.push(MatRed.mark(mid, 99, 99));
    } else b.rmarks = [MatRed.mark(mid, b.T)];
  },
  // Inside Out: her belly first, then the ring
  pressAim(b) {
    const S = MAT_RV.press;
    const ring = b.ring().map(q => ({ ...q, r0: S.r, r: S.r1 }));
    b.rmarks = b.ph === 0 ? [MatRed.mark(Shape.circle(b.x, b.y, S.r), b.T), ...ring.map(q => MatRed.mark(q, 99, 99))] : ring.map(q => MatRed.mark(q, b.T));
  },
  // the marks that land now
  land(b, opts = {}) {
    const now = b.rmarks.filter(k => !k.done && b.t >= k.at);
    now.forEach(k => { k.done = true; });
    return now;
  },

  // Each frame, before her own moves: what he is doing, and her Red moves
  step(b, dt) {
    const P = G.player;
    if (P) { if (b.rlx !== undefined && dt > 0) { b.rvx = chase(b.rvx || 0, (P.x - b.rlx) / dt, 10, dt); b.rvy = chase(b.rvy || 0, (P.y - b.rly) / dt, 10, dt); } b.rlx = P.x; b.rly = P.y; }
    if (b.state === 'reel') b.rnext = null;   // (a thread that caught him has had its second chance)
    if (!MAT_RED_STATES.includes(b.state)) return null;
    return MatRed[b.state](b, dt);
  },

  rStitch(b, dt) {
    const S = MAT_RV.stitch, q = b.target();
    if (!b.locked) {
      b.lookAgain();
      if (b.t < b.T - S.plant && dist(b, q) > S.reach[1] - 30) { const a = angTo(b, q); b.x += Math.cos(a) * S.step * dt; b.y += Math.sin(a) * S.step * dt; }
      MatRed.stitchAim(b);
      if (b.t >= b.T - S.lock) { b.locked = true; Sfx.play('matGlint'); b.glint(); }
    }
    if (b.t < b.T) return { face: b.aim, rate: 9 };
    const big = b.n === b.N - 1 && b.legs() === 2, ks = b.rmarks.map(k => k.s);
    b.hitAll(ks, big ? S.dmgBig : S.dmg);
    ks.forEach(c => b.stabFx(c, big));
    b.planted = big ? { 0: [ks[0].x, ks[0].y], 4: [ks[0].x, ks[0].y] } : ks.length > 1 ? { 0: [ks[0].x, ks[0].y], 4: [ks[1].x, ks[1].y] } : { [b.parts.legR.broken ? 4 : 0]: [ks[0].x, ks[0].y] };
    b.rhit = ks;
    if (++b.n >= b.N) { b.rmarks = []; b.rest(S.rec); return { face: b.aim, rate: 9 }; }
    b.locked = false; b.rside = -b.rside; b.t = 0; b.did = {};
    b.T = b.n === b.N - 1 && b.legs() === 2 ? S.last : b.n % 2 ? S.short : S.long;
    MatRed.stitchAim(b);
    return { face: b.aim, rate: 9 };
  },

  rSpit(b) {
    const C = MAT_RV.cross;
    if (!b.locked) { b.lookAgain(); MatRed.crossAim(b); if (b.t >= b.T - C.lock) { b.locked = true; Sfx.play('matGlint'); } }
    if (b.t < b.T) return { face: b.aim, rate: 8 };
    const ks = b.rmarks.filter(k => k.at <= b.T).map(k => k.s);
    b.hitAll(ks, C.dmg, { down: false });
    for (const s of ks) { Web.line(s.x, s.y, s.ang, s.len - 30); b.silkShot(s.ang, s.len); }
    if (b.ph === 0) { b.ph = 1; b.t = 0; b.T = C.mid; b.locked = false; b.did = {}; MatRed.crossAim(b); return { face: b.aim, rate: 8 }; }
    b.rmarks = []; b.rest(C.rec);
    return { face: b.aim, rate: 8 };
  },

  rCage(b) {
    const S = MAT_RV.press;
    let face = null;
    if (!b.locked) { b.lookAgain(); face = angTo(b, b.target()); MatRed.pressAim(b); if (b.t >= b.T - S.lock) { b.locked = true; Sfx.play('matGlint'); b.glint(); MatRed.pressAim(b); } }
    if (b.t < b.T) return { face, rate: 7 };
    if (b.ph === 0) {
      // her belly on the floor
      const c = b.rmarks[0].s;
      b.hitAll([c], S.dmg, { shove: 520, down: true });
      Sfx.play('matLand', 1); Cam.shake(12, 0.35); b.rig.squash(0.7);
      FX.crack(b.x, b.y, 120, 1.3); FX.dust(b.x, b.y, 18, null, { speed: 300, size: 12, up: 100 }); FX.ring(b.x, b.y, 20, c.r, MAT_COLS.edge, 0.35, 9);
      b.ph = 1; b.t = 0; b.T = S.then; b.did = {}; b.locked = true;
      MatRed.pressAim(b);
      return { face, rate: 7 };
    }
    if (b.once('slam')) { b.shapes = b.rmarks.map(k => k.s); b.hitAll(b.shapes, S.dmgRing, { shove: 520, down: true }); b.cageFx(); b.shapes = []; b.rmarks = []; }
    if (b.t >= b.T + 0.3) b.rest(S.rec - 0.3);
    return { face, rate: 7 };
  },

  rVenom(b) {
    const S = MAT_RV.ring;
    let face = null;
    if (!b.did.thrown) { b.lookAgain(); face = b.aim = angTo(b, b.target()); }
    if (b.rig.J && !b.did.thrown && Math.random() < 1 / 3) { const h = b.head; FX.bit(h.x + rand(-8, 8), h.y + rand(-8, 8), { z: b.rig.J.O.u + 6, vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(-40, 20), grav: 420, life: 0.5, cols: MAT_COLS.gore }); }
    if (b.t >= b.T && b.once('thrown')) {
      const q = b.target(), C = { x: q.x, y: q.y, r: 10 }, a0 = rand(TAU), dir = pick([-1, 1]), patch = !b.parts.spin.broken && b.act < 3 ? MATRON.moves.venom.patch : 0;
      pitClamp(C, 20);
      for (let i = 0; i < b.N; i++) {
        const a = a0 + dir * i * TAU / b.N, p = { x: C.x + Math.cos(a) * S.d, y: C.y + Math.sin(a) * S.d, r: 10 };
        pitClamp(p, 20);
        G.projectiles.push(new VenomGlob(b, Shape.circle(p.x, p.y, S.r), S.fly + i * S.every, patch));
      }
      G.projectiles.push(new VenomGlob(b, b.grow(Shape.circle(C.x, C.y, S.r)), S.fly + (b.N - 1) * S.every + S.late, patch));
      Sfx.play('matSpit'); Sfx.play('matSpit'); b.rig.squash(0.94);
    }
    if (b.did.thrown && b.t >= b.T + 0.35) b.rest(S.rec);
    return { face, rate: 6 };
  },

  rWheel(b) {
    const W = MAT_RV.wheel;
    for (const k of MatRed.land(b)) {
      b.hitAll([k.s], W.dmg, { shove: 160 });
      b.planted[k.leg] = [k.s.x, k.s.y];
      Sfx.play('matStab', 0); Cam.shake(4, 0.12);
      FX.crack(k.s.x, k.s.y, 56, 1.1); FX.dust(k.s.x, k.s.y, 6, null, { speed: 200, size: 8 });
      FX.cut(k.s.x, k.s.y, 60, -Math.PI / 2, 120, 3, { c: MAT_COLS.pale, dark: MAT_COLS.dark, life: 0.16 });
    }
    const last = b.rmarks.length ? b.rmarks[b.rmarks.length - 1].at : 0;
    if (b.t >= last + 0.25 && b.once('end')) { b.rmarks = []; b.rest(W.rec); }
    return { face: null };
  },

  rNest(b) {
    const N = MAT_RV.nest, n = b.nest, C = n.C, t = b.t;
    const on = a => ({ x: C.x + Math.cos(a) * N.R, y: C.y + Math.sin(a) * N.R });
    let face = null, rate = 12;
    if (t < N.run) {
      // to the ring
      const k = smooth(t / N.run), p = on(n.a0);
      b.x = lerp(n.from.x, p.x, k); b.y = lerp(n.from.y, p.y, k); face = angTo(n.from, p);
    } else if (t < N.run + N.round) {
      // round it, laying silk
      const a = n.a0 + n.dir * TAU * (t - N.run) / N.round, p = on(a);
      b.x = p.x; b.y = p.y; face = a + n.dir * Math.PI / 2; rate = 16;
      const go = Math.floor((t - N.run) / N.round * 30);
      for (; n.laid <= go; n.laid++) { const q = on(n.a0 + n.dir * TAU * n.laid / 30), kn = Web.knot(q.x, q.y); if (kn && !n.knots.includes(kn)) n.knots.push(kn); }
      if (Math.random() < 0.5) FX.dust(b.x, b.y, 1, face + Math.PI, { speed: 120, size: 6, life: 0.3 });
    } else if (t < N.leap) { face = angTo(b, C); rate = 8; if (b.once('turn')) n.at = { x: b.x, y: b.y }; }
    else {
      // up, and into the middle of it
      const k = clamp((t - N.leap) / (N.land - N.leap), 0, 1), at = n.at || { x: b.x, y: b.y };
      if (b.once('jump')) { Sfx.play('matLeap'); FX.dust(b.x, b.y, 12, null, { speed: 260, size: 10 }); b.rig.squash(1.1); }
      b.x = lerp(at.x, C.x, k); b.y = lerp(at.y, C.y, k); b.z = Math.sin(Math.PI * k) * 240; face = angTo(at, C);
    }
    for (const k of MatRed.land(b)) {
      if (k.s.k === 'band') {
        // the ring snaps shut
        b.hitAll([k.s], N.dmg, { shove: 200 });
        Sfx.play('matPluck'); Sfx.play('webCut', 2); Cam.shake(10, 0.3);
        // the ring tears as it snaps: a third of it stays on the floor, frayed, so the floor doesn't fill up with rings
        if (Web.w) { n.knots.forEach((kn, i) => { if (i % 3 && !kn.cut) Web.snap(kn, false); }); Web.w.dirty = true; }
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; FX.cut(C.x + Math.cos(a) * N.R, C.y + Math.sin(a) * N.R, 10, a + Math.PI / 2, rand(80, 130), 2.2, { c: i % 3 ? '#ff9ac0' : '#ffffff', dark: MAT_COLS.dark, life: 0.24 }); }
      } else {
        b.z = 0;
        b.hitAll([k.s], N.dmgLand, { shove: 420, down: true });
        b.rig.squash(0.65); Sfx.play('matLand', 1); Cam.shake(16, 0.4);
        FX.ring(C.x, C.y, 30, k.s.r * 1.1, MAT_COLS.edge, 0.45, 12); FX.dust(C.x, C.y, 20, null, { speed: 320, size: 12, up: 120 }); FX.crack(C.x, C.y, 120, 1.3);
        b.rmarks = []; b.nest = null; b.rest(N.rec);
        break;
      }
    }
    return { face, rate };
  },

  rLarder(b) {
    const V = MAT_RV.larder;
    for (const k of MatRed.land(b)) {
      const L = k.s;
      b.hitAll([L], V.dmg, { shove: 520, down: true });
      Sfx.play('matBarbs'); Sfx.play('webCut', 1); Cam.shake(6, 0.2);
      for (let i = 0; i < 7; i++) { const d = L.len * (i + 0.5) / 7; FX.bitBurst(L.x + Math.cos(L.ang) * d, L.y + Math.sin(L.ang) * d, 30, 3, { speed: 180, up: 160, cols: SILK_BITS }); }
    }
    if (b.t >= b.T + 0.3 && b.once('end')) { b.rmarks = []; b.rest(V.rec); }
    return { face: angTo(b, b.target()), rate: 3 };
  },

  // Her poses for the Red moves (her own skeleton; null: as she would be)
  pose(b, t, k) {
    const st = b.state, R = b.rig, n = R.time, whole = i => !(i === 0 && b.parts.legR.broken) && !(i === 4 && b.parts.legL.broken), lock = b.locked ? Math.sin(n * 70) * 0.02 : 0;
    const up = s => [50, s * 48, 56 + lock * 60], cocked = s => [30, s * 36, 62 + lock * 90];
    switch (st) {
      case 'rStitch': {
        const go = t > b.T - 0.09 || (t < 0.12 && b.n > 0), ks = go && t < 0.12 && b.rhit ? b.rhit : b.rmarks.map(m => m.s), hold = {}, big = ks.length === 1 && b.legs() === 2 && b.n >= b.N - 1;
        if (go) { if (big) { hold[0] = b.reachFor(ks[0].x - Math.sin(b.aim) * -30, ks[0].y + Math.cos(b.aim) * -30); hold[4] = b.reachFor(ks[0].x - Math.sin(b.aim) * 30, ks[0].y + Math.cos(b.aim) * 30); } else { hold[0] = b.reachFor(ks[0].x, ks[0].y); if (ks[1]) hold[4] = b.reachFor(ks[1].x, ks[1].y); } }
        else { hold[0] = t > 0.14 ? cocked(1) : up(1); hold[4] = t > 0.14 ? cocked(-1) : up(-1); }
        if (!whole(0)) delete hold[0]; if (!whole(4)) delete hold[4];
        return go ? { tip: -0.22, fwd: 14, crouch: 8, jaw: 0.7, abd: 0.35, a: 1, hold, k: 4.6 } : { tip: 0.4 + lock, fwd: -9, crouch: -3, jaw: 0.4 + k * 0.6, palp: 1, a: 1, abd: -0.2, hold, k: t < 0.12 ? 2.6 : 1.5 };
      }
      case 'rSpit': {
        const q = t - b.T;
        return q > -0.07 ? { crouch: 4, fwd: 4, tip: -0.42, abd: 2.3, jaw: 0.8, a: 1, k: 4.4 } : { crouch: 5 - k * 4, fwd: -4, tip: -0.2 - k * 0.2 + lock, abd: 0.5 + smooth(Math.min(1, k * 1.6)) * 1.35 + lock * 3, abs: (b.ph ? 0.1 : -0.1) + Math.sin(n * 18) * 0.05 * k, jaw: 0.3, a: 1, k: 1.3 };
      }
      case 'rCage': {
        const hold = {};
        if (b.ph === 0) {
          // up on the tips of her legs, every leg drawn in under her; then the belly comes down on the floor
          if (t > b.T - 0.06) { R.angs.forEach((a, i) => { if (whole(i)) hold[i] = [Math.cos(a) * 70, Math.sin(a) * 78, -14]; }); return { crouch: 26, tip: -0.06, abd: -0.2, jaw: 1, palp: 0.4, a: 1.4, hold, k: 6 }; }
          R.angs.forEach((a, i) => { if (whole(i)) hold[i] = [Math.cos(a) * 34, Math.sin(a) * 38, -20]; });
          return { lift: 18 * smooth(k), crouch: -6 * k, tip: 0.24 + lock, abd: -0.28, jaw: 0.4 + k * 0.6, palp: 1, a: 1, hold, k: 1.8 };
        }
        if (t >= b.T - 0.03) { for (const e of b.needles()) if (whole(e.i)) hold[e.i] = b.reachFor(e.x, e.y); return { crouch: 13, tip: -0.08, abd: -0.12, jaw: 1, palp: 0.2, a: 1.4, hold, k: 6 }; }
        R.angs.forEach((a, i) => { if (whole(i)) hold[i] = [Math.cos(a) * 64, Math.sin(a) * 74, 26]; });
        return { lift: 22 * smooth(clamp(t / 0.5, 0, 1)), crouch: t < 0.25 ? 18 : -2, tip: 0.22, abd: 0.25, jaw: 1, palp: 1, a: 1.4, hold, k: t < 0.25 ? 3 : 2 };
      }
      case 'rVenom': {
        const thrown = b.did.thrown, since = t - b.T, brace = {};
        for (const [i, s] of [[0, 1], [4, -1]]) if (whole(i)) { const a = b.ang + s * 0.95; brace[i] = b.reachFor(b.x + Math.cos(a) * 150, b.y + Math.sin(a) * 150); }
        if (!thrown) { const e = smooth(Math.min(1, k * 1.6)); return { crouch: -2 * e, fwd: -8 * e, tip: 0.6 * e + Math.sin(n * 20) * 0.03 * k, abd: -0.36 * e, jaw: 0.3 + k * 0.7, palp: 0.6 + Math.sin(n * 30) * 0.3, a: 1, hold: brace, k: t < 0.15 ? 3 : 1.8 }; }
        return since < 0.14 ? { crouch: 6, fwd: 14, tip: 0.0, abd: 0.15, jaw: 1, palp: 0.2, a: 1.4, hold: brace, k: 6 } : { crouch: 0, fwd: -4, tip: 0.3, abd: -0.2, jaw: 0.6, palp: 0.7, a: 1, hold: brace, k: 2.4 };
      }
      case 'rWheel': {
        // every leg raised round her, trembling; each goes down in its turn and stays in the floor
        const hold = {};
        R.angs.forEach((a, i) => { if (!whole(i)) return; const p = b.planted[i]; hold[i] = p ? b.reachFor(...p) : [Math.cos(a) * 60, Math.sin(a) * 70, 30 + Math.sin(n * 40 + i) * 3]; });
        return { lift: 10, crouch: 4, tip: 0.1 + Math.sin(n * 3) * 0.04, abd: 0.2, jaw: 0.6 + Math.sin(n * 16) * 0.2, palp: 1, a: 1.3, hold, k: 3.2 };
      }
      case 'rNest': {
        const N = MAT_RV.nest;
        if (t < N.run + N.round) return null;   // (running: her legs walk under her)
        if (t < N.leap) return { crouch: 18 * smooth(clamp((t - N.run - N.round) / 0.3, 0, 1)), tip: 0.08, abd: -0.3, jaw: 0.8, palp: 1, a: 1, k: 3 };
        return t < N.land - 0.05 ? { legs: 'leap', tip: 0.4, abd: 0.2, jaw: 1, a: 1, k: 3.6 } : { crouch: 20, tip: -0.1, abd: 0.3, jaw: 1, a: 1, k: 6 };
      }
      case 'rLarder': {
        // up on her hind legs, hauling the threads hand over hand
        const q = Math.sin(t * 9);
        return { tip: 0.5 + Math.sin(n * 2) * 0.03 + Math.abs(q) * 0.06, fwd: -8 + q * 3, crouch: -3 + Math.abs(q) * 3, jaw: 0.6 + q * 0.2, palp: 1, abd: -0.3, a: 1, hold: { 0: [40 + q * 12, 26, 64 + q * 8], 4: [40 - q * 12, -26, 64 - q * 8] }, k: 2 };
      }
    }
    return null;
  },
});

// Her Red marks: solid from when they turn (filling until they land), a faint outline before
const matRedGround = MatRed.drawGround;
MatRed.drawGround = function (ctx, b) {
  matRedGround(ctx, b);
  if (!b.red || !MAT_RED_STATES.includes(b.state) || !b.rmarks) return;
  for (const m of b.rmarks) {
    if (m.done) continue;
    if (b.t < m.from) Shape.draw(ctx, m.s, 0, undefined, 'next');
    else Shape.draw(ctx, m.s, clamp((b.t - m.from) / Math.max(0.01, m.at - m.from), 0, 1));
  }
};
// (the boss lab lists her Red moves too, in a Red run)
const matRedInit = MatRed.init;
MatRed.init = function (b) {
  matRedInit(b);
  const B = typeof BOSSES !== 'undefined' && BOSSES.matron, d = B && Object.getOwnPropertyDescriptor(B, 'lab');
  if (d && !d.get) { const base = d.value; Object.defineProperty(B, 'lab', { get: () => (isRed() ? base.concat(MAT_RED_MOVES) : base), configurable: true, enumerable: true }); }
};

// (player/kit.js strikeRoom asks the boss, when it can, what a blow does to the room)
Matron.prototype.struck = function (shape, whole) { MatRed.struck(this, shape, whole); };
