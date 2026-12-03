'use strict';
// What a fallen hunter's memory does in a fight. Their numbers and words are in data/memories.js; the Player calls
// these beside its gear and talent hooks. None of them changes a boss's Dominance score.

Object.assign(Player.prototype, {
  // Each step.
  tickMem(dt) {
    // Kindling: black flame wherever a dash takes him
    if (this.state === 'dash' && hasMem('kindling') && G.state === 'run') {
      if (!this.kindAt || dist(this, this.kindAt) > 34) { this.kindAt = { x: this.x, y: this.y }; G.projectiles.push(new BlackFlame(this.x, this.y)); }
    } else this.kindAt = null;
  },
  // How ready one is, 0 to 1, for its mark on screen
  memReady(id) {
    if (id === 'first') return clamp((G.simTime - (this.landAt ?? -99)) / MEM.first.calm, 0, 1);
    if (id === 'debt') return this.debt > 0 ? 1 : 0;
    return 1;
  },

  // Old Grip: a light attack has begun, and this is how many of the chain it is
  memLight() {
    if (!hasMem('grip') || this.pips !== MEM.grip.at) return;
    const e = memTarget(this, MEM.grip.reach, this.aim);
    if (e) G.projectiles.push(new MemShot(this, e, 'knife'));
  },
  // Empty Flask: he has drunk a potion
  memPotion() {
    if (!hasMem('flask')) return;
    const e = memTarget(this, MEM.flask.reach);
    if (e) G.projectiles.push(new MemShot(this, e, 'flask'));
  },

  // First Blood: whether this hit opens a fight. Every enemy the same swing reaches gets it.
  memOpen(a, isSkill) {
    if (!hasMem('first') || this.kind !== 'smash' || isSkill || !a.id || a.echo) return false;
    if (this.openAt === G.simTime) return true;
    if (G.simTime - (this.landAt ?? -99) < MEM.first.calm) return false;
    this.openAt = G.simTime;
    return true;
  },
  // One of his hits has landed (any of them).
  memLanded(e, open) {
    this.landAt = G.simTime;
    if (!open || this.openShown === G.simTime) return;
    this.openShown = G.simTime;
    FX.ring(e.x, e.y, e.r + 50, e.r, '#ff8a7a', 0.3, 6);
    FX.text(e.x, e.y, 'FIRST BLOOD', '#ff9a8a', 13, e.r * 1.8 + 64);
  },

  // Blood Debt: he has been hurt
  memHurt(dmg) {
    if (!hasMem('debt') || dmg <= 0) return;
    this.debt = Math.min(dmg * MEM.debt.k, this.atkP * MEM.debt.most);
  },
  // What this hit pays back, if it is a heavy attack
  memDebt(fin, a) { return fin && !a.echo && this.debt > 0 && hasMem('debt') ? this.debt : 0; },
  memPaid(e, n) {
    this.debt = 0;
    FX.text(e.x + 16, e.y, '+' + Math.round(n), '#ff5a6a', 15, e.r * 1.8 + 58);
    FX.bitBurst(e.x, e.y, e.isBoss ? 60 : 28, 12, { speed: 260, up: 220, life: 0.6, cols: ['#ffe0e4', '#ff4a5a', '#8c0c1c'] });
  },
});

// The living enemy a memory would go for: the nearest within reach, or the one he is facing (toward: an angle)
function memTarget(p, reach, toward) {
  let best = null, bs = 1e9;
  for (const e of G.enemies) {
    if (e.dead || e.hidden || e.team !== 'foe' || ['corpse', 'dying', 'intro', 'spawn'].includes(e.state)) continue;
    const d = dist(p, e) - e.r;
    if (d > reach) continue;
    const s = d + (toward === undefined ? 0 : Math.abs(angDiff(toward, angTo(p, e))) * 220);
    if (s < bs) { bs = s; best = e; }
  }
  return best;
}

// Something of his thrown at one enemy: Old Grip's knife of shadow, or the Empty Flask. It follows its target, and
// lands as one of his own hits (an echo, so nothing else of his is set off by it).
class MemShot {
  constructor(p, e, kind) {
    Object.assign(this, { p, e, kind, x: p.x, y: p.y, z: 44, t: 0, dead: false, ang: angTo(p, e), light: kind === 'knife' ? [120, 90, 255] : [110, 220, 150], spin: rand(TAU) });
    Sfx.play(kind === 'knife' ? 'poke' : 'dash');
  }
  update(dt) {
    const e = this.e, M = MEM[this.kind === 'knife' ? 'grip' : 'flask'];
    this.t += dt;
    if (e.dead || e.state === 'corpse' || this.t > 2) { this.dead = true; return; }
    const d = dist(this, e), step = M.speed * dt;
    this.ang = angTo(this, e);
    if (d > step + e.r * 0.5) { this.x += Math.cos(this.ang) * step; this.y += Math.sin(this.ang) * step; return; }
    this.dead = true;
    const P = this.p;
    if (P.dead) return;
    if (P.strike(e, P.atkP * M.mult, { id: this.kind === 'knife' ? 'KNIFE' : 'FLASK', echo: true, stagger: M.stagger, kb: this.kind === 'knife' ? 60 : 160, tier: this.kind === 'knife' ? 1 : 2 }, true)) feel(this.kind === 'knife' ? 1 : 2, e);
    if (this.kind === 'flask') { Sfx.play('stoneOpen'); FX.bitBurst(e.x, e.y, e.isBoss ? 60 : 30, 14, { speed: 300, up: 240, life: 0.6, cols: ['#f0fff8', '#8affb8', '#2aa860', '#d4def0'] }); }
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S);
    if (this.kind === 'knife') {
      // a short blade of shadow, point first, with a violet edge
      const a = Math.atan2(Math.sin(this.ang) * TILT, Math.cos(this.ang)), c = Math.cos(a), s = Math.sin(a), [line, , edge, hot, tip] = FLAME.shade.map(h => packRGB(...hexRGB(h)));
      for (let k = -9; k <= 5; k++) { const x = Math.round(X + c * k), y = Math.round(Y + s * k); L.dot(x, y - 1, edge); L.dot(x, y + 1, edge); L.dot(x, y, k > 2 ? tip : k > -4 ? line : hot); }
      L.dot(Math.round(X + c * 6), Math.round(Y + s * 6), tip);
    } else {
      // a small glass flask, turning over as it flies
      const q = Math.floor((this.t * 14 + this.spin) % 4), glass = packRGB(212, 222, 240), green = packRGB(138, 255, 184), dark = packRGB(20, 40, 44);
      const pts = q % 2 ? [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]] : [[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-1, 0], [1, 0], [-1, 1], [1, 1]];
      for (const [dx, dy] of pts) { L.dot(X + dx + 1, Y + dy, dark); L.dot(X + dx - 1, Y + dy, dark); L.dot(X + dx, Y + dy + 1, dark); L.dot(X + dx, Y + dy - 1, dark); }
      pts.forEach(([dx, dy], i) => L.dot(X + dx, Y + dy, i < 2 ? glass : green));
    }
    L.end();
  }
}

// Kindling: a patch of black flame on the floor. Anything of the enemy's standing in it burns, a bite at a time.
// (Damage over time: it never makes anything flinch. See bleedHit in player/gear.js.)
class BlackFlame {
  constructor(x, y) { Object.assign(this, { x, y, z: 0, t: 0, tick: MEM.kindling.every * 0.5, dead: false, seed: Math.floor(rand(999)), light: [90, 60, 220] }); }
  update(dt) {
    const K = MEM.kindling, P = G.player;
    this.t += dt;
    if (this.t > K.life) { this.dead = true; return; }
    const left = 1 - this.t / K.life;
    if (Math.random() < dt * 14 * left + dt * 3) FX.flame(this.x + rand(-K.r, K.r) * 0.6, this.y + rand(-K.r, K.r) * 0.4, { h: rand(16, 34) * (0.5 + left * 0.5), w: rand(5, 9), life: rand(0.25, 0.45), rise: 28 });
    if ((this.tick -= dt) > 0) return;
    this.tick = K.every;
    if (P.dead) return;
    for (const e of G.enemies) {
      if (e.dead || e.team !== 'foe' || (e.z || 0) > 40 || dist(this, e) > K.r + e.r * 0.6) continue;
      // (patches overlap along a dash: one bite a tick, whichever of them it stands in)
      if (G.simTime - (e.kindled ?? -9) < K.every * 0.9) continue;
      const dmg = Math.max(1, P.atkP * K.k);
      if (bleedHit(e, dmg)) { e.kindled = G.simTime; FX.text(e.x + rand(-12, 12), e.y, Math.round(dmg), '#b49cff', 11, e.r * 1.8 + 32); }
    }
  }
  // scorched floor under it, fading
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), K = MEM.kindling, left = 1 - this.t / K.life, tick = Math.floor(this.t * 8), dark = packRGB(8, 4, 22, 190), edge = packRGB(74, 40, 190);
    for (let i = 0; i < 46; i++) {
      if (hash2(i, tick >> 1, this.seed) > 0.25 + left * 0.6) continue;
      const a = hash2(i, 3, this.seed) * TAU, d = Math.sqrt(hash2(i, 5, this.seed)) * K.r, x = this.x + Math.cos(a) * d, y = this.y + Math.sin(a) * d;
      const X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y) * ART_S);
      L.row(X - 1, Y, 3, dark); L.dot(X, Y, i % 5 ? dark : edge);
    }
    L.end();
  }
  draw() {}
}
