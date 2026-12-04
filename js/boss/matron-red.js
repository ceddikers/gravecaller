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
    const r = P.takeHit(dmg * b.dmgMult, b, { ang: angTo(b, P) });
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

// (player/kit.js strikeRoom asks the boss, when it can, what a blow does to the room)
Matron.prototype.struck = function (shape, whole) { MatRed.struck(this, shape, whole); };
