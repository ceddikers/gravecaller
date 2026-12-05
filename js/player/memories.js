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
    if (hasMem('razor') && this.pips === MEM.razor.at) G.projectiles.push(new RazorCut(this, this.atkAng));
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

// ---------------------------------------------------------------- (v0.48.0) the many more
// The numbers and words are in data/memories.js. player.js calls memDmg, memStagger, memSure and memHit from strike,
// enemies/wolf.js calls memKill, and the rest wrap hooks that are already there.

Object.assign(Player.prototype, {
  // How much more this hit deals, for the memories he holds
  memDmg(e, a, isSkill, fin) {
    if (!G.run || !G.run.mems || !G.run.mems.length) return 1;
    let k = 1;
    if (fin && !a.echo && this.whet > 0 && hasMem('whet')) { k *= 1 + MEM.whet.per * this.whet; this.whetUsed = true; }
    if (fin && hasMem('exec') && e.maxHp && e.hp < e.maxHp * MEM.exec.below) k *= MEM.exec.k;
    if (isSkill && hasMem('surge')) k *= MEM.surge.k;
    if (hasMem('stand') && this.hp < this.maxHp * MEM.stand.below) k *= MEM.stand.k;
    if (hasMem('pride') && this.hp >= this.maxHp - 0.5) k *= MEM.pride.k;
    if (hasMem('giant') && (e.isBoss || e.marked || e.denChamp)) k *= MEM.giant.k;
    return k;
  },
  memStagger(fin) { return fin && hasMem('stun') ? MEM.stun.k : 1; },
  // Poise: a perfect dodge makes his next hit a sure crit
  memSure(a) {
    if (!this.poised || a.echo || !hasMem('poise')) return false;
    this.poised = false;
    return true;
  },
  // One of his hits has landed (after everything else of his has had it)
  memHit(e, dmg, a, fin, isSkill, crit) {
    if (!G.run || !G.run.mems || !G.run.mems.length) return;
    // Whetstone: lights sharpen the next heavy attack, which spends it all
    if (hasMem('whet')) {
      if (this.kind === 'light' && !isSkill && !fin && !a.echo && this.whetAt !== G.simTime) { this.whetAt = G.simTime; this.whet = Math.min(MEM.whet.most, (this.whet || 0) + 1); }
      if (this.whetUsed) { this.whetUsed = false; this.whet = 0; }
    }
    if (crit && !a.echo) {
      if (hasMem('keen') && !e.dead && !G.projectiles.some(q => q instanceof Bleed && q.e === e && !q.dead)) this.bleedOf(e, dmg * MEM.keen.k);
      if (hasMem('spark')) this.mp = Math.min(this.maxMp, this.mp + MEM.spark.mp);
    }
    // Aftershock: once a swing, round the first thing it hit
    if (fin && !a.echo && hasMem('quake') && this.quakeAt !== G.simTime) {
      this.quakeAt = G.simTime;
      G.projectiles.push(new Aftershock(e.x, e.y, e));
    }
  },
  // (a bleed of the Tooth's kind, worth dmg in all)
  bleedOf(e, dmg) {
    if (!e.measure && (!e.die || (!e.def && !e.isBoss))) return;
    if (!e.dead && e.state !== 'corpse') G.projectiles.push(new Bleed(e, dmg));
  },
  // Something of the enemy's has died, by anyone's hand
  memKill(e) {
    if (!G.run || !G.run.mems || !G.run.mems.length || this.dead || G.state !== 'run') return;
    if (hasMem('harvest')) this.mend(this.maxHp * MEM.harvest.heal);
    if (hasMem('spoils')) this.mp = Math.min(this.maxMp, this.mp + MEM.spoils.mp);
    if (hasMem('pyre')) G.projectiles.push(new Pyre(e.x, e.y, e.r));
    if (hasMem('frenzy')) {
      this.frenzy = (this.frenzy || []).filter(t => t > G.simTime).concat(G.simTime + MEM.frenzy.time).slice(-MEM.frenzy.most);
      this.recalc();
    }
  },
});

{
  const P = Player.prototype, tick0 = P.tickMem, ready0 = P.memReady, hurt0 = P.memHurt, potion0 = P.memPotion, guard0 = P.gearGuard, dodge0 = P.gearDodge, skill0 = P.gearSkill, recalc0 = P.recalc;
  P.tickMem = function (dt) {
    tick0.call(this, dt);
    const dash = this.state === 'dash';
    if (dash && !this.wasDash && hasMem('wind')) this.mp = Math.min(this.maxMp, this.mp + MEM.wind.mp);
    // Trail of Cuts: everything the dash goes through, once
    if (dash && hasMem('rend') && G.state === 'run') {
      if (!this.wasDash || !this.rendHit) this.rendHit = new Set();
      for (const e of [...G.enemies]) {
        if (e.dead || e.hidden || e.team !== 'foe' || this.rendHit.has(e) || (e.z || 0) > 40 || ['corpse', 'dying', 'intro', 'spawn'].includes(e.state) || dist(this, e) > e.r + this.r + 12) continue;
        this.rendHit.add(e);
        if (this.strike(e, this.atkP * MEM.rend.k, { id: 'REND', echo: true, stagger: MEM.rend.stagger, kb: 40, tier: 1 }, true)) {
          const sa = Math.atan2(Math.sin(this.ang) * TILT, Math.cos(this.ang));
          FX.cut(e.x, e.y, e.isBoss ? 60 : 24, sa, 110, 2.2, { c: '#bfe0ff', dark: '#1c2c5c', life: 0.24 });
          feel(1, e);
        }
      }
    }
    this.wasDash = dash;
    // Bloodrush and Adrenaline wear off
    if ((this.frenzy && this.frenzy.length && this.frenzy[0] <= G.simTime) || (this.rushT && this.rushT <= G.simTime)) {
      if (this.frenzy) this.frenzy = this.frenzy.filter(t => t > G.simTime);
      if (this.rushT <= G.simTime) this.rushT = 0;
      this.recalc();
    }
  };
  P.memReady = function (id) {
    if (id === 'whet') return (this.whet || 0) / MEM.whet.most;
    if (id === 'iron') return clamp((G.simTime - (this.ironAt ?? -99)) / MEM.iron.cd, 0, 1);
    if (id === 'spite') return clamp((G.simTime - (this.spiteAt ?? -99)) / MEM.spite.cd, 0, 1);
    if (id === 'poise') return this.poised ? 1 : 0;
    if (id === 'frenzy') return ((this.frenzy || []).filter(t => t > G.simTime).length) / MEM.frenzy.most;
    if (id === 'rush') return this.rushT > G.simTime ? 1 : 0;
    return ready0.call(this, id);
  };
  // Spite: being hit throws them back
  P.memHurt = function (dmg) {
    hurt0.call(this, dmg);
    if (!hasMem('spite') || dmg <= 0 || G.simTime - (this.spiteAt ?? -99) < MEM.spite.cd) return;
    this.spiteAt = G.simTime;
    const S = MEM.spite;
    FX.ring(this.x, this.y, 20, S.r, '#ff7a5a', 0.35, 8);
    FX.bitBurst(this.x, this.y, 30, 20, { speed: 360, up: 200, life: 0.6, cols: ['#fff0e0', '#ff7a5a', '#8c2018'] });
    Sfx.play('slam');
    let first = null;
    for (const e of [...G.enemies]) if (!e.dead && e.team === 'foe' && (e.z || 0) <= 70 && dist(this, e) < S.r + e.r && this.strike(e, this.atkP * S.k, { id: 'SPITE', echo: true, stagger: S.stagger, kb: 360, tier: 3 }, true)) first = first || e;
    if (first) feel(2, first);
  };
  // Adrenaline: a potion
  P.memPotion = function () {
    potion0.call(this);
    if (hasMem('rush')) { this.rushT = G.simTime + MEM.rush.time; this.recalc(); FX.ring(this.x, this.y, 10, 130, '#ffd27a', 0.4, 6); }
  };
  // Iron Skin: now and then a hit does nothing
  P.gearGuard = function (dmg, src, opts) {
    if (hasMem('iron') && dmg > 0 && G.simTime - (this.ironAt ?? -99) >= MEM.iron.cd) {
      this.ironAt = G.simTime;
      FX.ring(this.x, this.y, 30, 70, '#d4def0', 0.3, 6);
      FX.text(this.x, this.y, 'IRON SKIN', '#d4def0', 14, 110);
      Sfx.play('block');
      return { dmg: 0, firm: true };
    }
    return guard0.call(this, dmg, src, opts);
  };
  // Poise and Still Mind: a perfect dodge
  P.gearDodge = function (src) {
    dodge0.call(this, src);
    if (hasMem('poise')) this.poised = true;
    if (hasMem('focus')) this.mp = Math.min(this.maxMp, this.mp + MEM.focus.mp);
  };
  // Conduit: a skill
  P.gearSkill = function (cost) {
    const c = skill0.call(this, cost);
    if (hasMem('conduit')) this.mend(this.maxHp * MEM.conduit.heal);
    return c;
  };
  // Gambler's Eye, Bloodrush and Adrenaline change what he is
  P.recalc = function () {
    recalc0.call(this);
    if (!G.run || !G.run.mems) return;
    if (hasMem('lucky')) this.crit = Math.min(1, this.crit + MEM.lucky.crit);
    const n = hasMem('frenzy') ? (this.frenzy || []).filter(t => t > G.simTime).length : 0;
    if (n) this.aspd *= 1 + MEM.frenzy.per * n;
    if (hasMem('rush') && this.rushT > G.simTime) this.aspd *= MEM.rush.k;
  };
}

// Aftershock: the floor jumps round where a heavy attack landed, a moment after it
class Aftershock {
  constructor(x, y, e) { Object.assign(this, { x, y, e, z: 0, t: 0, dead: false, done: false }); }
  update(dt) {
    this.t += dt;
    if (this.t > 0.5) { this.dead = true; return; }
    if (this.done || this.t < 0.08) return;
    this.done = true;
    const P = G.player, Q = MEM.quake;
    FX.crack(this.x, this.y, Q.r * 0.6);
    FX.ring(this.x, this.y, 20, Q.r, '#e8c890', 0.3, 6);
    FX.dust(this.x, this.y, 12, null, { speed: 260, size: 9, up: 60, life: 0.6 });
    if (P.dead) return;
    let first = null;
    for (const e of [...G.enemies]) if (e !== this.e && !e.dead && e.team === 'foe' && (e.z || 0) <= 40 && dist(this, e) < Q.r + e.r && P.strike(e, P.atkP * Q.k, { id: 'QUAKE', echo: true, stagger: Q.stagger, kb: 160, tier: 2 }, true)) first = first || e;
    if (first) feel(2, first);
  }
  draw() {}
}

// Pyre: what died bursts, a moment later. (A burst that kills makes another: each body only ever bursts once.)
class Pyre {
  constructor(x, y, r) { Object.assign(this, { x, y, r, z: 0, t: 0, dead: false, light: [255, 120, 60] }); }
  update(dt) {
    this.t += dt;
    if (this.t < 0.14) return;
    this.dead = true;
    const P = G.player, Q = MEM.pyre;
    FX.ring(this.x, this.y, this.r, Q.r, '#ff9a4a', 0.32, 7);
    for (let i = 0; i < 6; i++) FX.flame(this.x + rand(-30, 30), this.y + rand(-20, 20), { h: rand(30, 50), w: rand(7, 11), life: rand(0.3, 0.5), rise: 40 });
    FX.bitBurst(this.x, this.y, 20, 18, { speed: 320, up: 260, life: 0.6, cols: ['#fff2c0', '#ff9a4a', '#a8381c', '#2a0a04'] });
    Sfx.play('stoneOpen');
    if (P.dead) return;
    for (const e of [...G.enemies]) if (!e.dead && e.team === 'foe' && (e.z || 0) <= 40 && dist(this, e) < Q.r + e.r) P.strike(e, P.atkP * Q.k, { id: 'PYRE', echo: true, stagger: Q.stagger, kb: 200, tier: 2 }, true);
  }
  draw() {}
}

// Razor Wind: a pale cut that runs along the floor and goes through everything in its way
class RazorCut {
  constructor(p, ang) { const R = MEM.razor; Object.assign(this, { x: p.x + Math.cos(ang) * 40, y: p.y + Math.sin(ang) * 40, ang, z: 0, t: 0, gone: 0, hit: new Set(), dead: false, light: [140, 180, 255] }); Sfx.play('dash'); void R; }
  update(dt) {
    const R = MEM.razor, P = G.player, c = Math.cos(this.ang), n = Math.sin(this.ang), step = R.speed * dt;
    this.t += dt; this.gone += step; this.x += c * step; this.y += n * step;
    if (this.gone > R.len || this.x < 0 || this.y < 0 || this.x > G.room.W || this.y > G.room.H) { this.dead = true; return; }
    if (Math.random() < 0.6) FX.bit(this.x - n * rand(-R.w, R.w) * 0.5, this.y + c * rand(-R.w, R.w) * 0.5, { z: rand(4, 24), vx: c * 60, vy: n * 60, vz: rand(30, 90), grav: 120, life: 0.35, cols: ['#f4f8ff', '#9fc0ff', '#3a4c9c'] });
    let first = null;
    if (!P.dead) for (const e of [...G.enemies]) {
      if (e.dead || e.team !== 'foe' || this.hit.has(e) || (e.z || 0) > 70) continue;
      const dx = e.x - this.x, dy = e.y - this.y, along = dx * c + dy * n, side = -dx * n + dy * c;
      if (Math.abs(along) > 24 + e.r || Math.abs(side) > R.w / 2 + e.r) continue;
      this.hit.add(e);
      if (P.strike(e, P.atkP * R.mult, { id: 'RAZOR', echo: true, stagger: R.stagger, kb: 90, tier: 1 }, true)) first = first || e;
    }
    if (first) feel(1, first);
  }
  // a thin bright crescent, bowed forward, a little above the floor
  draw(ctx) {
    const R = MEM.razor, L = PixLayer.begin(ctx), c = Math.cos(this.ang), n = Math.sin(this.ang), fade = 1 - this.gone / R.len;
    const edge = packRGB(58, 76, 156, Math.round(255 * Math.min(1, fade * 1.5))), mid = packRGB(159, 192, 255), hot = packRGB(244, 248, 255);
    for (let s = -R.w / 2; s <= R.w / 2; s += 2) {
      const q = s / (R.w / 2), bow = (1 - q * q) * 14, x = this.x + c * bow - n * s, y = this.y + n * bow + c * s;
      const X = Math.round(scrX(x, y) * ART_S), Y = Math.round(scrY(x, y, 18) * ART_S), core = Math.abs(q) < 0.6;
      L.dot(X, Y - 1, edge); L.dot(X, Y + 1, edge); L.dot(X, Y, core ? hot : mid);
    }
    L.end();
  }
}
