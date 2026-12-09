'use strict';
// One of his shadows leads the rest (the rules are in data/data.js). If it's a champion, then for as long
// as it stands its bond changes how he fights. A better grade makes the bond better. With no champion
// out at all there is no bond, but the fallen get back up quickly. Nothing here makes a shadow stronger
// because the hunter is.

const PACK_REFORM = 2;   // how many times faster a fallen one comes back, with no champion out and another standing
const packOnly = shadows => !shadows.some(s => s.deployed && isChampion(s.type));

// Each number in brackets is for one grade, Common to Marshal. say: (bond, grade). by: what a grade
// changes
const BONDS = {
  ridgeback: {
    name: 'Broad Back', k: [0.4, 0.5, 0.6, 0.7, 0.8], range: 320, by: (B, g) => `${Math.round(B.k[g] * 100)}% of the hit`,
    say: (B, g) => `while it is within ${meters(B.range)}, it takes ${Math.round(B.k[g] * 100)}% of every hit meant for you`,
  },
  ashfang: {
    name: 'Blood Scent', cd: [3.2, 2.8, 2.4, 2, 1.6], mult: 1.5, by: (B, g) => `every ${B.cd[g]} s`,
    say: (B, g) => `when your heavy attack lands, he pounces on the same enemy for ${B.mult} times his damage. At most every ${B.cd[g]} s`,
  },
  bell: {
    name: 'Sanctuary', cd: [18, 16, 14, 12, 10], stagger: [6, 8, 10, 12, 14], r: 240, by: (B, g) => `${B.stagger[g]} Stagger, every ${B.cd[g]} s`,
    say: (B, g) => `a bell of shade covers you. It stops one whole hit, then rings: ${B.stagger[g]} Stagger to everything within ${meters(B.r)}, and small enemies are thrown back. It returns after ${B.cd[g]} s`,
  },
  vael: {
    name: 'Second Blade', every: 3, k: [0.45, 0.55, 0.7, 0.85, 1], delay: 0.3, by: (B, g) => `${Math.round(B.k[g] * 100)}% of its damage`,
    say: (B, g) => `every third heavy attack that lands is struck again by his sword, for ${Math.round(B.k[g] * 100)}% of its damage`,
  },
  matron: {
    name: 'Common Thread', time: 5, k: [0.3, 0.4, 0.5, 0.65, 0.8], stagger: [3, 4, 5, 6, 7], by: (B, g) => `${Math.round(B.k[g] * 100)}% shared, or ${B.stagger[g]} Stagger`,
    say: (B, g) => `your light attacks tie enemies together for ${B.time} s. A heavy attack on one also deals ${Math.round(B.k[g] * 100)}% of its damage to the others, or adds ${B.stagger[g]} Stagger if there are none`,
  },
  thole: {
    name: 'Homeward', most: 3, life: 8, mult: [0.8, 1, 1.2, 1.5, 1.8], by: (B, g) => `${B.mult[g]} times your attack`,
    say: (B, g) => `a heavy attack that lands leaves an orb there for ${B.life} s, up to ${B.most}. A perfect dodge calls them home to Thole, and each hits everything in its way for ${B.mult[g]} times your attack`,
  },
  chiyo: {
    name: 'Held Breath', most: 8, still: 0.8, mult: [0.22, 0.28, 0.35, 0.45, 0.55], stagger: 0.5, by: (B, g) => `${B.mult[g]} times your attack from each`,
    say: (B, g) => `each light attack that lands leaves a bud on the enemy, up to ${B.most}. Go ${B.still} s without attacking, and they all bloom: each deals ${B.mult[g]} times your attack and adds ${B.stagger} Stagger`,
  },
  serpent: {
    name: 'Envenom', time: 4, tick: 0.5, k: [0.12, 0.15, 0.19, 0.24, 0.3], by: (B, g) => `${B.k[g]} times your attack, twice a second`,
    say: (B, g) => `each heavy attack that lands leaves venom on the enemy for ${B.time} s. It deals ${B.k[g]} times your attack every ${B.tick} s, and another heavy attack starts it again`,
  },
  leaper: {
    name: 'Snare', hold: [1.4, 1.8, 2.2, 2.6, 3], stagger: [4, 5, 6, 8, 10], by: (B, g) => `${B.hold[g]} s, or ${B.stagger[g]} Stagger`,
    say: (B, g) => `a perfect dodge wraps your attacker in silk, and it can't move for ${B.hold[g]} s. A boss takes ${B.stagger[g]} Stagger instead`,
  },
  warden: {
    name: 'Stay of Execution', hp: [0.15, 0.2, 0.25, 0.35, 0.45], by: (B, g) => `${Math.round(B.hp[g] * 100)}% of your health`,
    say: (B, g) => `once in each room, a hit that would kill you leaves you with ${Math.round(B.hp[g] * 100)}% of your health`,
  },
  golem: {
    name: 'Furnace Heart', mult: [1.6, 2, 2.5, 3, 3.6], r: 175, by: (B, g) => `${B.mult[g]} times your attack`,
    say: (B, g) => `every skill you use also sets off a burst of black fire round you, for ${B.mult[g]} times your attack`,
  },
  eel: {
    name: 'Lifeblood', heal: [0.02, 0.025, 0.03, 0.04, 0.05], cd: 1.5, by: (B, g) => `${B.heal[g] * 100}% of your health`,
    say: (B, g) => `each heavy attack that lands heals ${B.heal[g] * 100}% of your health. At most every ${B.cd} s`,
  },
};

// The champion whose bond he has now, or null: the one leading, while it stands.
function bondNow(type) {
  if (G.state !== 'run' || G.exam) return null;
  const lead = leadOf(G.save.shadows);
  if (!lead || !BONDS[lead.type] || (type && lead.type !== type)) return null;
  return G.allies.find(a => a.sh === lead && !a.dead) || null;
}
// How ready it is, 0 to 1, for a bond that has to be.
function bondReady(a) {
  const B = BONDS[a.type], p = G.player;
  if (a.type === 'warden') return p.stayed === G.room ? 0 : 1;
  if (a.type === 'vael') return p.bondN / (B.every - 1);
  if (a.type === 'thole') return homeOrbs().length / B.most;
  if (a.type === 'chiyo') return Math.max(0, ...heldBuds().map(q => q.n)) / B.most;
  if (!B.cd) return 1;
  const cd = Array.isArray(B.cd) ? B.cd[a.grade] : B.cd;
  return clamp(1 - (p.bondAt - G.simTime) / cd, 0, 1);
}

Object.assign(Player.prototype, {
  // when his bond is next ready; how many finishers have counted toward it; the room his life was spared in
  bondAt: 0, bondN: 0, stayed: null,

  // A finisher of his has hit something. shape: what it covered
  bondFinisher(e, shape, dmg, a) {
    this.gearFinisher(e, shape, a);
    const w = bondNow();
    if (!w || !e || a.echo) return;
    const B = BONDS[w.type], ready = G.simTime >= this.bondAt;
    if (w.type === 'ashfang' && ready && !e.dead && bondPounce(w, e, B.mult)) this.bondAt = G.simTime + B.cd[w.grade];
    if (w.type === 'thole') this.leaveOrb(e);
    if (w.type === 'serpent') envenom(e);
    if (w.type === 'eel' && ready && this.hp < this.maxHp) {
      this.bondAt = G.simTime + B.cd;
      const n = this.maxHp * B.heal[w.grade];
      this.hp = Math.min(this.maxHp, this.hp + n);
      FX.text(this.x, this.y, '+' + Math.max(1, Math.round(n)), '#8affb8', 16, 120);
      FX.bitBurst(e.x, e.y, 30, 8, { ang: angTo(e, this), spread: 0.4, speed: 320, up: 120, cols: ['#eafff8', '#6cf8d0', '#8a5cff'] });
    }
    if (w.type === 'matron' && this.tied(e)) {
      const others = G.enemies.filter(q => q !== e && this.tied(q));
      e.tieT = 0;
      for (const q of others) {
        if (Shape.hits(shape, q)) continue;        // (the finisher has already hit it)
        FX.cut((e.x + q.x) / 2, (e.y + q.y) / 2, 40, Math.atan2((q.y - e.y) * TILT, q.x - e.x), dist(e, q), 3, { c: '#f0e6ff', dark: '#24107a', life: 0.2 });
        this.strike(q, dmg * B.k[w.grade], { id: 'ECHO', echo: true, stagger: (a.stagger || 6) * B.k[w.grade], kb: 60, tier: 2 });
      }
      for (const q of others) q.tieT = 0;
      if (!others.length && !e.dead && e.takeHit) e.takeHit(1, this, { ang: angTo(this, e), tier: 1, stagger: B.stagger[w.grade], echo: true });
      FX.bitBurst(e.x, e.y, 40, 12, { speed: 240, up: 180, cols: SHADE_COLS });
      Sfx.play('matSnap');
    }
    if (w.type === 'vael' && ++this.bondN >= B.every) {
      this.bondN = 0;
      G.projectiles.push(new Echo(shape, dmg * B.k[w.grade], { id: 'ECHO', stagger: (a.stagger || 6) * B.k[w.grade], kb: 120, tier: 3 }, B.delay));
      FX.cut(w.x, w.y, 60, angTo(w, e), 130, 4, { c: '#ffd68a', dark: '#1a0c30', life: 0.25 });
      w.rig.flinch && shadeBurst(w.x, w.y, 6, 44, w.r);
    }
  },

  // A light of his has landed.
  bondLight(e) {
    if (!e.dead && e.state !== 'corpse' && bondNow('chiyo')) leaveBud(e);
    if (!e.dead && e.state !== 'corpse' && bondNow('matron')) { if (!this.tied(e)) Sfx.play('thread'); e.tieT = G.simTime + BONDS.matron.time; }
  },
  tied: e => !e.dead && !e.hidden && e.tieT > G.simTime,

  // He has dodged somebody at the last moment.
  bondDodge(src) {
    const home = bondNow('thole');
    if (home) this.callOrbs(home);
    const w = bondNow('leaper');
    if (!w || !src || src.dead || !G.enemies.includes(src)) return;
    const B = BONDS.leaper;
    if (src.isBoss || (src.def && (src.def.heavy || src.def.rooted))) { if (src.takeHit) src.takeHit(1, this, { ang: angTo(this, src), tier: 1, stagger: B.stagger[w.grade], echo: true }); } else G.projectiles.push(new Snare(src, B.hold[w.grade]));
    Sfx.play('thread');
  },

  // He is using a skill.
  bondSkill() {
    const w = bondNow('golem');
    if (!w) return;
    const B = BONDS.golem, shape = Shape.circle(this.x, this.y, B.r);
    let first = null;
    for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && this.strike(e, this.atkP * B.mult[w.grade], { id: 'BURST', echo: true, stagger: 4, kb: 220, tier: 2 }, true)) first = first || e;
    FX.ring(this.x, this.y, 20, B.r, '#8a6cff', 0.4, 12);
    for (let i = 0; i < 14; i++) { const q = i / 14 * TAU, d = B.r * rand(0.45, 0.85); FX.flame(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, { h: rand(26, 50), w: rand(7, 11), life: rand(0.3, 0.55) }); }
    Sfx.play('bondFire');
    if (first) feel(2, first);
  },

  // Before he is hurt. Returns how much of the hit is left, or null if it is stopped.
  bondGuard(dmg, src, opts) {
    const w = bondNow();
    if (!w || opts.hazard || dmg <= 0) return dmg;
    const B = BONDS[w.type];
    if (w.type === 'ridgeback' && dist(w, this) < B.range) {
      const part = dmg * B.k[w.grade];
      if (w.takeHit(part, src || this, { ang: src ? angTo(src, w) : 0, tier: 1, kb: 30 })) {
        shadeStreak(this, w);
        FX.ring(w.x, w.y, 14, 70, '#8a6cff', 0.35, 6);
        Sfx.play('bondBlock');
        return dmg - part;
      }
    }
    if (w.type === 'bell' && G.simTime >= this.bondAt) {
      this.bondAt = G.simTime + B.cd[w.grade];
      this.iframes = 0.6;
      if (G.boss) G.run.hits++;                    // it was still a hit, for his feats and Dominance
      for (const e of [...G.enemies]) if (!e.dead && e.takeHit && !e.hidden && dist(e, this) - e.r < B.r) e.takeHit(1, this, { ang: angTo(this, e), tier: 4, kb: 520, stagger: B.stagger[w.grade], echo: true });
      FX.ring(this.x, this.y, 20, B.r, '#c8b4ff', 0.6, 14); FX.ring(this.x, this.y, 10, B.r * 0.6, '#ffffff', 0.35, 6);
      shadeRing(this.x, this.y, 46, 12, 34);
      Sfx.play('toll', 1.2); Cam.shake(10, 0.35);
      return null;
    }
    return dmg;
  },

  // He is about to die. Returns true if he doesn't.
  bondStay() {
    const w = bondNow('warden');
    if (!w || this.stayed === G.room) return false;
    this.stayed = G.room;
    this.hp = this.maxHp * BONDS.warden.hp[w.grade];
    this.iframes = 1.4; G.slowT = Math.max(G.slowT, 0.9);
    FX.ring(this.x, this.y, 200, 20, '#8a6cff', 0.5, 14); FX.ring(this.x, this.y, 10, 260, '#ffffff', 0.5, 8);
    shadeBurst(this.x, this.y, 26, 90); shadeStreak(this, w);
    Sfx.play('bondStay'); Cam.shake(16, 0.5);
    return true;
  },

  // Each tied enemy has a ring of thread round it, and one to the next.
  drawTies(ctx) {
    if (!bondNow('matron')) return;
    const list = G.enemies.filter(this.tied);
    if (!list.length) return;
    const L = PixLayer.begin(ctx), t = Math.floor(G.time * 12), dark = packRGB(22, 8, 70, 220), mid = packRGB(138, 108, 255), tip = packRGB(240, 230, 255);
    const at = e => [scrX(e.x, e.y) * ART_S, scrY(e.x, e.y, (e.z || 0) + e.r * 0.9) * ART_S];
    for (let i = 1; i < list.length; i++) {
      const a = at(list[i - 1]), b = at(list[i]), n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
      for (let j = 0; j <= n; j++) { const u = j / n, x = Math.round(lerp(a[0], b[0], u)), y = Math.round(lerp(a[1], b[1], u) + Math.sin(Math.PI * u) * 5); L.dot(x, y + 1, dark); L.dot(x, y, modp(j - t * 2, 16) < 2 ? tip : mid); }
    }
    for (const e of list) {
      const [X, Y] = at(e), r = e.r * 0.9 * ART_S, n = Math.ceil(r * 5);
      for (let j = 0; j < n; j++) { const q = j / n * TAU, x = Math.round(X + Math.cos(q) * r), y = Math.round(Y + Math.sin(q) * r * 0.4); if (Math.sin(q) < -0.1 && j % 2) continue; L.dot(x, y + 1, dark); L.dot(x, y, modp(j + t, 11) < 2 ? tip : mid); }
    }
    L.end();
  },

  // The bell over him, while it can stop a hit: two rings of light turning opposite ways, and its sides.
  drawBond(ctx) {
    this.drawTies(ctx);
    const w = bondNow('bell');
    if (!w || G.simTime < this.bondAt || this.dead) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S), t = Math.floor(G.time * 10);
    const [line, , edge, hot, tip] = FLAME.shade.map(h => packRGB(...hexRGB(h)));
    for (const [r, up, dir, n] of [[27, 0, 1, 26], [14, 58, -1, 14]]) for (let i = 0; i < n; i++) {
      const a = i / n * TAU + dir * t * 0.06, x = X + Math.round(Math.cos(a) * r), y = Y - up + Math.round(Math.sin(a) * r * 0.5), near = Math.sin(a) > 0;
      L.row(x - 1, y, 4, near ? hot : edge); if (near && i % 2) L.row(x, y, 2, tip);
    }
    // its sides, flaring out toward the bottom, in short broken strokes
    for (let k = 4; k < 58; k++) {
      if ((k + t) % 9 > 6) continue;
      const u = k / 58, r = Math.round(27 - 13 * Math.pow(u, 0.6));
      for (const s of [-1, 1]) { L.dot(X + s * (r + 1), Y - k, line); L.dot(X + s * r, Y - k, (k + t) % 9 === 6 ? tip : hot); }
    }
    L.dot(X, Y - 62, tip); L.row(X - 1, Y - 61, 3, hot); L.dot(X, Y - 60, line);
    L.end();
  },
});

// Ashfang drops whatever he is doing and pounces, through the dark if he has to.
function bondPounce(w, e, mult) {
  if (w.sig || w.sigNext || !SIG_FREE.includes(w.state)) return false;
  w.move = null; w.rig.paw = null; w.z = 0;
  if (dist(w, e) - e.r > 330 || dist(w, e) < e.r + w.r * 0.6 || Nav.way(w, e)) sigWarp(w, e, e.r + 150);
  w.forced = e; w.forcedT = 3; w.boost = mult; w.gnashed = false;
  w.startWindup(e, 'lunge'); w.t = w.windDur() * 0.55;
  shadeRing(w.x, w.y, w.r * 1.4, 7, 20);
  return true;
}

// Silk round something, holding it where it is.
class Snare {
  constructor(e, t) { Object.assign(this, { e, t, max: t, x: e.x, y: e.y, z: 0, dead: false, light: [200, 200, 230] }); for (const q of G.projectiles) if (q instanceof Snare && q.e === e) q.dead = true; }
  update(dt) {
    const e = this.e;
    this.t -= dt;
    if (this.t <= 0 || e.dead) { this.dead = true; FX.bitBurst(this.x, this.y, 16, 10, { speed: 150, up: 160, cols: ['#ffffff', '#c8c4dc', '#8a6cff'] }); return; }
    if (e.state === 'air') { this.x = e.x; this.y = e.y; } else { e.x = this.x; e.y = this.y; e.kx = e.ky = 0; if (e.vx !== undefined) e.vx = e.vy = 0; if (e.pace) e.pace = 0; }
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), e = this.e, X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, e.z || 0) * ART_S), R = Math.round(e.r * 1.25 * ART_S) + 4, H = Math.round(R * 0.9) + 8, k = Math.min(1, (this.max - this.t) / 0.15);
    const silk = packRGB(236, 232, 248), dim = packRGB(150, 140, 190), line = packRGB(40, 28, 70);
    for (let i = 0; i < (this.strands || 6); i++) {
      // a strand from the floor on one side, over it, to the other
      const a = i * 1.05 + 0.3, x0 = X + Math.round(Math.cos(a) * R), y0 = Y + Math.round(Math.sin(a) * R * 0.5), x1 = X - Math.round(Math.cos(a + 0.5) * R), y1 = Y - Math.round(Math.sin(a + 0.5) * R * 0.4) - 2, n = Math.ceil(R * 2.6 + H * 1.4);
      for (let j = 0; j <= n * k; j++) {
        const u = j / n, x = Math.round(lerp(x0, x1, u)), y = Math.round(lerp(y0, y1, u) - Math.sin(Math.PI * u) * H * (0.5 + (i % 3) * 0.22));
        L.dot(x, y + 1, line); L.dot(x, y, j % 11 < 2 || i % 2 === 0 ? silk : dim);
      }
      L.row(x0 - 1, y0, 3, dim); L.dot(x0, y0, silk);
    }
    L.end();
  }
}

// (Matron Silk's Cradle, boss/matron.js: here because it is a kind of Snare, which is defined above)
// Cradle: one of his shadows wound in silk and hoisted on a thread. It stays there, out of the fight, until the silk
// gives or he cuts it down: any attack of his thrown beside it.
class Cradle extends Snare {
  constructor(e, t, cut) { super(e, t); this.cut = cut; this.up = 0; }
  update(dt) {
    const e = this.e, P = G.player;
    super.update(dt);
    if (this.dead) { e.z = 0; return; }
    this.up = Math.min(1, this.up + dt * 2.4);
    e.z = 46 * smooth(this.up); e.wait = 0.5; e.kx = e.ky = 0;
    if (P && !P.dead && P.state === 'attack' && dist(P, e) < this.cut + e.r) {
      this.dead = true; e.z = 0;
      FX.bitBurst(e.x, e.y, 40, 24, { speed: 260, up: 260, cols: SILK_BITS }); FX.ring(e.x, e.y, 14, 90, '#ffe4ee', 0.3, 7); FX.text(e.x, e.y, 'FREED', '#c8b4ff', 14, 100);
      Sfx.play('webCut', 2);
    }
  }
  draw(ctx) {
    // the thread it hangs by, then the silk round it
    const e = this.e, x = scrX(e.x, e.y), y = scrY(e.x, e.y, (e.z || 0) + e.r * 2), P = 1 / ART_S;
    ctx.fillStyle = 'rgba(255,246,252,0.85)'; ctx.fillRect(Math.round(x / P) * P, y - 900, P, 900);
    ctx.fillStyle = 'rgba(120,104,140,0.7)'; ctx.fillRect((Math.round(x / P) + 1) * P, y - 900, P, 900);
    super.draw(ctx);
  }
}
