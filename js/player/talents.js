'use strict';
// What talents do in a fight. Their numbers and rules are in data/talents.js; the Player calls these.

const chainMax = () => (tal('fifth') ? 5 : 4);
const dashMax = () => DASH.charges + (tal('wind') ? 1 : 0) + memCharges();   // (memCharges: player/memories.js)
const twinStep = () => mutOf('shade') === 'B';
const wolfBite = () => { const sh = owned_('ashfang'); return sh ? shadowStats('ashfang', sh.grade, sh.level).dmg * TN.wolf.k[sh.grade] : 0; };
const SHADE_COLS = ['#f0e6ff', '#8a5cff', '#2a1478'];

Object.assign(Player.prototype, {
  tickTalents(dt) {
    // dash and Shade Step charges: the cooldown brings back one at a time
    if (this.dashN < dashMax() && this.dashCd <= 0) { this.dashN++; if (this.dashN < dashMax()) this.dashCd = this.dashCdMax; }
    if (twinStep() && this.shadeN < 2 && this.cd.shade <= 0) { this.shadeN++; if (this.shadeN < 2) this.cd.shade = BLINK.cd; }
    if (this.unseenT > 0 && (this.unseenT -= dt) <= 0) this.seen();
  },
  // A new room starts fresh.
  resetTalents() {
    this.dashN = dashMax(); this.shadeN = 2;
    this.resN = 0;
    this.tempo = 0; this.rhythm = []; this.flourish = false; this.freeSwing = false;
    this.cutting = false; this.from = null;
    this.seen();
    this.resetGear();
  },
  seen() { this.unseenT = 0; if (this.lastSeen) this.lastSeen.dead = true; this.lastSeen = null; },

  // ------------------------------------------------------------------ Blade

  // The finisher that would come out now, and whether a Flourish would pay for it.
  nextSmash() {
    const free = this.flourish && this.pips < 4;
    return { free, n: free ? 4 : this.pips };
  },
  pipsHeld() { return tal('unbroken') && G.enemies.some(e => !e.dead && !e.hidden && e.state !== 'corpse' && dist(this, e) - e.r < TN.unbroken); },

  // A finisher has hit something.
  landFinisher(a) {
    this.gainAuth(AUTH.smash[this.spent]);
    if (tal('rResonance')) this.resonate();
    if (!tal('rhythm') || this.freeSwing) return;
    const key = `${a.id}/${a.mult}`;   // (the three- and four-pip Gravebreakers share an id, not a strength)
    if (this.rhythm.includes(key)) this.rhythm = [];
    this.rhythm.push(key);
    if (this.rhythm.length < TN.rhythm) return;
    this.rhythm = []; this.flourish = true;
    Sfx.play('flourish');
    FX.ring(this.x, this.y, 10, 70, '#ffd75a', 0.4, 5);
    FX.bitBurst(this.x, this.y, 50, 14, { speed: 200, up: 260, cols: ['#ffffff', '#ffe08a', '#e07a20'] });
  },
  // Resonance: every so many finishers ring. The one before it hums, so he knows.
  resonate() {
    const R = TN.res;
    if (++this.resN < R.every) {
      if (this.resN === R.every - 1) { Sfx.play('bellTap'); FX.ring(this.x, this.y, 12, 50, '#8a6cff', 0.4, 4); }
      return;
    }
    this.resN = 0;
    Sfx.play('resonate');
    FX.ring(this.x, this.y, 10, 90, '#e4d8ff', 0.25, 5);
    this.ringOut({ x: this.x, y: this.y, r: 36, far: R.r, speed: R.speed, w: 22, tall: 8 }, this.atkP * R.mult, { id: 'RES', echo: true, stagger: R.stagger[gradeOf('bell')], kb: R.kb, tier: R.tier });
  },
  // The same cut again, a little later.
  aftercut(shape, dmg, a) {
    if (!tal('aftercut') || this.spent < 4) return;
    G.projectiles.push(new Echo(shape, dmg * TN.aftercut.k, { id: 'ECHO', stagger: a.stagger * TN.aftercut.k, kb: 140, tier: 2 }, TN.aftercut.delay));
  },
  // A finisher killed e.
  reaper(e, ang) {
    const R = TN.reach;
    G.projectiles.push(new Rend(e.x, e.y, ang, this.atkP * R.mult, { speed: R.speed, life: R.life, stagger: R.stagger, skip: e, cols: ['#04101c', '#1c6fe0', '#7fe0ff', '#ffffff'], glow: '#3f8cff' }));
    Sfx.play('reaper');
  },
  // Severance: the cut opens along the way he came.
  sever(a, dmg) {
    const f = this.from || this, ang = this.atkAng, len = dist(f, this) + 80, back = 30;
    const shape = Shape.lane(f.x - Math.cos(ang) * back, f.y - Math.sin(ang) * back, ang, len + back, a.lane);
    G.projectiles.push(new Echo(shape, dmg, { ...a, finisher: true }, a.late, first => {
      this.landFinisher(a);
      this.aftercut(shape, dmg, a);
      this.bondFinisher(first, shape, dmg, a);
    }));
  },

  // ------------------------------------------------------------------ Phantom

  // After a perfect dodge.
  dodgeTalents() {
    if (tal('tempo')) { this.tempo = Math.min(TN.tempo.most, this.tempo + 1); Sfx.play('tempo', this.tempo); }
    if (tal('rSilk')) { const S = TN.silk, g = gradeOf('matron'); G.projectiles.push(new ShadeWeb(this.x, this.y, S.r, S.life, { slow: S.slow[g], stagger: S.stagger[g] })); Sfx.play('thread'); }
    if (tal('ghost')) {
      this.seen();
      this.unseenT = TN.ghost;
      this.lastSeen = { x: this.x, y: this.y, z: 0, r: this.r, ang: this.thU, team: 'ally', decoy: true, dead: false, state: 'gone', takeHit() { return null; } };
      const b = G.boss;
      if (b && !b.down && !b.clash && !b.check && !b.staged) b.tgt = this.lure();
      shadeBurst(this.x, this.y, 8, 40);
    }
    if (tal('after')) {
      for (const q of G.phantoms) if (q.follow) q.leave();
      G.phantoms.push(new Afterimage(this));
      Sfx.play('afterimage');
    }
  },
  // Who a boss goes for while it can't find him.
  lure() {
    const live = G.allies.filter(a => !a.dead && !a.hidden), lead = leadOf(G.save.shadows);
    return live.find(a => a.sh === lead) || live[0] || this.lastSeen || this;
  },

  // Called as he dashes: what he goes past, and what he cuts.
  dashPast() {
    if (tal('blink') && this.lightDown && !this.cutting && this.dashT < 0.07) {
      this.cutting = true; this.kind = 'light';
      FX.slash({ src: this, ang: this.dashAng, z: 24, ...slashCols(), r: 92, a0: 2.3, a1: -2.3, tilt: -0.12, w: 30, sweep: DASH.dur * 0.8, life: 0.2 });
      Sfx.play('blinkCut');
    }
    const slip = tal('slip'), B = TN.blink;
    if (!slip && !this.cutting) return;
    for (const e of G.enemies) {
      if (e.dead || (e.z || 0) > 70 || !this.canStepTo(e)) continue;
      const d = dist(this, e) - e.r;
      if (slip && d < this.r + 8 && !this.slipSet.has(e)) { this.slipSet.add(e); e.slipT = G.simTime + TN.slip; Sfx.play('slip'); FX.bitBurst(e.x, e.y, 30, 8, { speed: 190, up: 160, cols: ['#ffffff', '#8ff0ff', '#1a6cb0'] }); continue; }
      if (this.cutting && d < B.reach && !this.cutSet.has(e)) {
        this.cutSet.add(e);
        if (this.strike(e, this.lightDmg(B.mult), { id: 'BLINK', ...B })) feel(B.tier, e);
      }
    }
  },
  dashDone() {
    if (!this.cutting) return;
    this.cutting = false;
    this.pips = Math.min(chainMax(), Math.max(this.pips, this.savedPips) + 1);
    this.chainT = 0.6;
  },
  lightDmg(mult) { return this.atkP * mult * (tal('whet') ? TN.whetted : 1); },

  // Predator. A spot is a part of a boss, or a side of anything else.
  spotOf(e) { return e.partFor ? e.partFor(this) : this.sideOf(e) || 'side'; },
  exposed(e, spot) { return !!e.pred && e.pred.till > G.simTime && e.pred.spot === spot; },
  stalk(e, spot) {
    const N = TN.predator, now = G.simTime, p = e.pred = e.pred || { spot: '', n: 0, at: -9, till: -9 };
    if (now < p.till + N.rest) return;
    p.n = p.spot === spot && now - p.at < N.gap ? p.n + 1 : 1;
    p.spot = spot; p.at = now;
    if (p.n < N.hits) return;
    p.n = 0; p.till = now + N.time;
    Sfx.play('expose');
    FX.ring(e.x, e.y, e.r * 2.4, e.r, '#ffd75a', 0.35, 5);
  },

  // ------------------------------------------------------------------ versions of skills

  throwRend(dmg) {
    const a = this.atkAng, c = Math.cos(a), n = Math.sin(a), at = s => [this.x + c * 30 - n * s, this.y + n * 30 + c * s];
    const C = skfCols(), look = { fx: true, cols: ['#0b0626', '#6a48e0', C[2], C[3]] };   // (o only changes how it looks)
    if (mutOf('rend') !== 'A') { G.projectiles.push(new Rend(...at(0), a, dmg, { step: mutOf('rend') === 'B', ...look })); this.rendFx(G.projectiles.slice(-1)); return; }
    const each = dmg / REND.mult * TWIN.mult;
    G.projectiles.push(new Rend(...at(-TWIN.off), a + TWIN.turn, each, look), new Rend(...at(TWIN.off), a - TWIN.turn, each, { returns: true, ...look, cols: ['#05030f', '#2a1478', '#b49cff', C[3]] }));
    this.rendFx(G.projectiles.slice(-2));
  },
  // (looks only, from here to rendStep)
  // A groove under each crescent, and shards where it ends. Two that cross flash as they do, and
  // the one that comes back is caught.
  rendFx(list) {
    const P = this;
    SkillFX.flare(this.x + Math.cos(this.atkAng) * 78, this.y + Math.sin(this.atkAng) * 78, 20, 20, { ang: this.atkAng + Math.PI / 2 });
    list.forEach((r, i) => {
      const x = r.x, y = r.y, ang = r.ang;
      let far = 0;
      SkillFX.add('scar', x, y, {
        ang, life: 0.5, on: () => !r.dead && G.projectiles.includes(r), len: () => (far = r.back ? far : Math.max(far, Math.hypot(r.x - x, r.y - y))),
        done: () => {
          if (r.back && dist(r, P) < 70) { SkillFX.flare(P.x, P.y, 40, 30, { ang: r.ang, life: 0.2 }); SkillFX.add('tongues', P.x, P.y, { pts: [[-22, 8, 12, 0], [22, 8, 12, 0.03], [0, 14, 9, 0.05]], life: 0.3 }); } else SkillFX.shards(r.x, r.y, 30, 16, { ang: r.ang, spread: 0.8, speed: 300, up: 110 });
        },
      });
      if (!i || list.length < 2) return;
      let side = 0, met = false;
      const o = list[0], c = Math.cos(this.atkAng), n = Math.sin(this.atkAng);
      SkillFX.add('cross', x, y, { life: 0.01, on: () => !met && !r.dead && !o.dead && !r.back, step: () => {
        const s = Math.sign(-(r.x - o.x) * n + (r.y - o.y) * c);
        if (side && s !== side) { met = true; const mx = (r.x + o.x) / 2, my = (r.y + o.y) / 2; for (const t of [0.6, -0.6]) SkillFX.flare(mx, my, 32, 44, { ang: ang + t, life: 0.24 }); SkillFX.shards(mx, my, 30, 14, { speed: 260, up: 120 }); }
        side = s;
      } });
    });
  },
  // Vital Chain: it is ready again
  chainFx(e) {
    SkillFX.add('chain', e.x, e.y, { z: e.isBoss ? 70 : 30, life: 0.6, cols: skfAir() });
    SkillFX.sigil(this.x, this.y, 58, { wait: 0.22, life: 0.4, shut: true, marks: 6, near: true });
  },
  // Alpha Lunge: three furrows behind him, as from a claw, as far as he goes
  lungeFx() {
    const x = this.x, y = this.y, ang = this.atkAng, c = Math.cos(ang), n = Math.sin(ang);
    SkillFX.add('scar', x, y, { ang, rows: [-20, 0, 20], life: 0.7, on: () => this.state === 'rush', len: () => Math.max(0, (this.x - x) * c + (this.y - y) * n) });
    SkillFX.add('tongues', x, y, { pts: [[-n * 26, c * 26, 20, 0], [n * 26, -c * 26, 20, 0], [-c * 16, -n * 16, 28, 0.02]], life: 0.36 });
    SkillFX.add('pierce', x, y, { ang, z: 36, len: 120, life: 0.26, cols: skfAir() });
  },
  // Cyclone Cut: the groove, and for Maelstrom all it draws in. Both last as long as the spin does.
  spinFx() {
    const S = this.spin, on = () => this.state === 'spin' && this.spin === S && !S.out && !this.dead;
    SkillFX.add('groove', this.x, this.y, { r: CYCLONE.range, life: 0.35, on, done: q => { if (!this.dead && S.out) SkillFX.shards(q.x, q.y, 34, 12, { speed: 330, up: 90, cols: skfAir().slice(1).reverse() }); } });
    if (mutOf('cyclone') === 'A') SkillFX.add('swirl', this.x, this.y, { r: MAELSTROM.r, life: 0.3, on });
  },
  // Rend Step: to the near side of whatever the crescent hit.
  rendStep(e) {
    if (this.dead || G.lockInput || !this.canStepTo(e) || ['dash', 'rush', 'blink', 'spin'].includes(this.state) || (this.leap && this.leap.on && !this.leap.landed)) return;
    const a = angTo(e, this), to = { x: e.x + Math.cos(a) * (e.r + 54), y: e.y + Math.sin(a) * (e.r + 54), r: this.r };
    if (dist(this, e) < e.r + 70) return;
    keepInRoom(to, 2);
    this.stepIn = null;
    const was = { x: this.x, y: this.y, pic: shadeCopy(this.rig.spr) };
    this.warpTo(to.x, to.y, angTo(to, e));
    if (was.pic) SkillFX.add('echoes', was.x, was.y, { tx: to.x, ty: to.y, pics: [was.pic], life: 0.34 });
    SkillFX.flare(e.x, e.y, 34, 38, { ang: this.thU + 0.7, life: 0.22 }); SkillFX.flare(e.x, e.y, 34, 38, { ang: this.thU - 0.7, life: 0.22, wait: 0.04 });
    this.dashI = Math.max(this.dashI, RENDSTEP.safe);
    Sfx.play('blink');
  },
  // Maelstrom: drags in whatever can be dragged.
  drag(dt) {
    for (const e of G.enemies) {
      if (e.dead || e.isBoss || e.hidden || e.state === 'spawn' || (e.def && (e.def.heavy || e.def.rooted))) continue;
      const d = dist(this, e), near = e.r + this.r + 22;
      if (d - e.r > MAELSTROM.r || d <= near) continue;
      const a = angTo(e, this), v = Math.min(MAELSTROM.pull * dt, d - near);
      e.x += Math.cos(a) * v; e.y += Math.sin(a) * v;
      keepInRoom(e);
    }
    if (Math.random() < dt * 34) {
      const a = rand(TAU), r = rand(0.6, 1) * MAELSTROM.r;
      FX.spark(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, { z: rand(4, 40), vx: -Math.cos(a) * r * 1.9, vy: -Math.sin(a) * r * 1.9, life: 0.42, size: rand(3, 6), color: Math.random() < 0.5 ? '#8a6cff' : '#5fe2ff' });
    }
  },
  // Rising Cyclone: the spin ends going up.
  uproot() {
    const shape = Shape.circle(this.x, this.y, RISE.range);
    let first = null;
    FX.slash({ src: this, ang: this.thU, z: 38, ...slashCols(), r: RISE.range * 0.85, a0: -0.7, a1: 2.4, tilt: 1.25, w: 52, sweep: 0.08, life: 0.24, big: true });
    FX.ring(this.x, this.y, 20, RISE.range, '#8a6cff', 0.35, 8);
    FX.dust(this.x, this.y, 14, null, { speed: 220, size: 9, up: 180 });
    Sfx.play('uproot');
    SkillFX.add('helix', this.x, this.y, { life: 0.4, cols: skfAir() });
    SkillFX.sigil(this.x, this.y, RISE.range, { life: 0.45, marks: 12, spin: -3 });
    SkillFX.add('tongues', this.x, this.y, { pts: [...Array(10)].map((_, i) => [Math.cos(i / 10 * TAU) * RISE.range * 0.86, Math.sin(i / 10 * TAU) * RISE.range * 0.86, 15 + (i % 3) * 4, i * 0.008]), life: 0.4 });
    for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && this.strike(e, this.atkP * RISE.mult * this.skillP, RISE, true)) first = first || e;
    if (first) feel(RISE.tier, first);
    this.pips = Math.min(chainMax(), this.pips + RISE.pips);
  },

  // ------------------------------------------------------------------ what it looks like

  // Something he has slipped past: a thin pale ring at its feet, under every warning.
  drawSlips(ctx) {
    const list = G.enemies.filter(e => !e.dead && !e.hidden && e.slipT > G.simTime);
    if (!list.length) return;
    const L = PixLayer.begin(ctx);
    for (const e of list) markDashes(L, shapePts(Shape.circle(e.x, e.y, e.r * 1.2 + 12)), packRGB(143, 240, 255, 235), 3);
    L.end();
  },
  // Something exposed: four gold corners round it.
  drawExposed(ctx) {
    for (const e of G.enemies) {
      if (e.dead || e.hidden || !e.pred || e.pred.till <= G.simTime) continue;
      const L = PixLayer.begin(ctx), left = (e.pred.till - G.simTime) / TN.predator.time, spr = e.rig && e.rig.spr;
      const w = Math.round((e.r * 1.25 + 8) * ART_S) + (Math.floor(G.time * 8) % 2), X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, (e.z || 0) + (e.isBoss ? 70 : 24)) * ART_S);
      const h = Math.min(w, spr && spr.h ? Math.round(spr.h * 0.36) : w), line = packRGB(20, 10, 4), hot = packRGB(255, 240, 176), gold = packRGB(255, 190, 70), n = 3 + Math.ceil(left * 4);
      for (const [o, c] of [[1, line], [0, 0]]) for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i < n; i++) {
        const col = c || (i < 2 ? hot : gold);
        L.row(X + sx * (w - i) - o, Y + sy * h - o, 1 + o * 2, col); if (o) L.row(X + sx * (w - i) - o, Y + sy * h + o, 1 + o * 2, col);
        if (i < n - 1) L.row(X + sx * w - o, Y + sy * (h - i), 1 + o * 2, col);
      }
      L.end();
    }
  },
});

// ---------------------------------------------------------------- a cut that comes later

// shape: where it lands. a: the attack it counts as. then(first): called if it hits anything.
class Echo {
  constructor(shape, dmg, a, delay, then) {
    this.shape = shape; this.dmg = dmg; this.a = a; this.t = this.max = delay; this.then = then;
    this.x = shape.x; this.y = shape.y; this.dead = false;
  }
  update(dt) {
    this.t -= dt;
    if (this.t > 0 || this.dead) return;
    this.dead = true;
    const P = G.player, s = this.shape, main = !!this.a.finisher;
    let first = null;
    if (!P.dead) for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(s, e) && P.strike(e, this.dmg, main ? this.a : { ...this.a, echo: true }, !main)) first = first || e;
    if (main) P.strikeRoom(s, this.a);
    this.show(main);
    if (first) { feel(main ? this.a.tier : 2, first); if (this.then) this.then(first); } else if (main) Cam.shake(8, 0.25);
  }
  show(main) {
    const s = this.shape, tone = main ? { c: '#8ff0ff', dark: '#06142c' } : { c: '#8a6cff', dark: '#0a0420' };
    Sfx.play(main ? 'severCut' : 'echo');
    if (s.k === 'lane') {
      const c = Math.cos(s.ang), n = Math.sin(s.ang), sa = Math.atan2(n * TILT, c), m = Math.max(4, Math.round(s.len / 70));
      for (let i = 0; i < m; i++) {
        const d = (i + 0.5) / m * s.len, off = (i % 2 ? 1 : -1) * s.w * 0.16;
        FX.cut(s.x + c * d - n * off, s.y + n * d + c * off, 26 + (i % 3) * 12, sa + (i % 2 ? 0.5 : -0.5), s.w * (main ? 1.9 : 1.4), main ? 6 : 4, { life: 0.22 + i * 0.015, ...tone });
        FX.flame(s.x + c * d + rand(-16, 16), s.y + n * d + rand(-10, 10), { h: rand(26, 48), w: rand(6, 10), life: rand(0.3, 0.5) });
      }
      FX.cut(s.x + c * s.len / 2, s.y + n * s.len / 2, 34, sa, s.len * 1.05, main ? 7 : 4, { life: 0.28, c: '#ffffff', dark: tone.dark });
      return;
    }
    if (s.k === 'cone') { FX.slash({ src: { x: s.x, y: s.y }, ang: s.ang, z: 40, r: s.r * 0.8, a0: 2.1, a1: -2.2, tilt: 0.3, w: 40, sweep: 0.05, life: 0.24, big: true, cols: ['#05030f', '#3a1ea0', '#9a6cff', '#f0e6ff'] }); return; }
    FX.ring(s.x, s.y, s.r * 0.3, s.r, '#8a6cff', 0.38, 9);
    for (let i = 0; i < 3; i++) FX.cut(s.x, s.y, 14 + i * 12, -0.5 + i * 0.5, s.r * 1.5, 5, { life: 0.24, ...tone });
    for (let i = 0; i < 10; i++) { const a = rand(TAU), r = rand(0.2, 0.85) * s.r; FX.flame(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, { h: rand(22, 42), w: rand(6, 10), life: rand(0.3, 0.55) }); }
  }
  drawMark(ctx) {
    const L = PixLayer.begin(ctx);
    markDashes(L, shapePts(this.shape), this.a.finisher ? packRGB(143, 240, 255, 200) : packRGB(138, 108, 255, 170), 4);
    L.end();
  }
  draw() {}
}

// ---------------------------------------------------------------- Impale

// A blade of shade left in a wound. Small enemies are held where they are; on a boss it tears at the
// part it went into.
class Pin {
  constructor(e, p) {
    this.e = e; this.t = 0; this.n = 0; this.dead = false;
    this.ang = angTo(p, e); this.part = e.parts ? aimedPart(e) : null;   // (if he aimed at one)
    this.small = !e.isBoss && !(e.def && (e.def.heavy || e.def.rooted));
    this.x = this.hx = e.x; this.y = this.hy = e.y;
    this.power = p.atkP * p.skillP;
    e.pin = this;
    if (this.small) SkillFX.add('shackle', e.x, e.y, { e, life: 0.25, on: () => !this.dead && !e.dead && G.projectiles.includes(this) });
    if (this.small) SkillFX.add('blades', e.x, e.y, { e, life: 0.16, on: () => !this.dead && !e.dead && G.projectiles.includes(this) });
    SkillFX.add('pinEnd', e.x, e.y, { life: 0.01, on: () => !this.dead && G.projectiles.includes(this), done: () => SkillFX.shards(e.x, e.y, (e.z || 0) + (e.isBoss ? 78 : 34), 12, { speed: 230, up: 190 }) });
    Sfx.play('pin');
  }
  update(dt) {
    const e = this.e;
    this.t += dt;
    if (e.dead || e.state === 'corpse' || e.pin !== this || this.t > IMPALE.time + 0.01) { this.dead = true; if (e.pin === this) e.pin = null; return; }
    if (this.small) {
      if (e.state === 'air') { this.hx = e.x; this.hy = e.y; } else { e.x = this.hx; e.y = this.hy; e.kx = e.ky = 0; }
    }
    this.x = e.x; this.y = e.y;
    if (this.t < (this.n + 1) * IMPALE.every) return;
    this.n++;
    const z = e.isBoss ? 70 : 26;
    FX.bitBurst(e.x, e.y, z, 6, { speed: 190, up: 170, cols: SHADE_COLS });
    if (e.isBoss) {
      const part = this.part && e.parts[this.part];
      if (!part || part.broken || e.hidden || e.clash || e.staged || !G.player.canStepTo(e)) return;
      wearPart(e, this.part, this.power * IMPALE.part);
      return;
    }
    const dmg = this.power * IMPALE.mult, hidden = e.hidden;
    if (hidden || !e.takeHit(dmg, G.player, { ang: this.ang, kb: 1, tier: this.small ? 2 : 1, stagger: 0.5, echo: true })) return;
    FX.text(e.x, e.y, Math.round(dmg), '#c8b4ff', 12, e.r * 1.8 + 40);
    if (this.small && !e.dead && !['air', 'down', 'getup', 'spawn'].includes(e.state)) { e.releaseToken(); if (e.stop) e.stop(); e.state = 'stumble'; e.t = 0; e.react = 0.42; }
  }
  draw(ctx) {
    const e = this.e, L = PixLayer.begin(ctx), z = (e.z || 0) + (e.isBoss ? 78 : e.r * 1.1), sx = Math.cos(this.ang), X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, z) * ART_S);
    const d = sx >= 0 ? -1 : 1, cols = ['#0b0626', '#6a48e0', '#f0e6ff', '#2a1478'].map(h => packRGB(...hexRGB(h)));
    // a thin blade going in at a slant, with its guard and grip
    for (let i = -1; i <= 17; i++) L.row(X + d * Math.round(i * 0.7) - 1, Y - i, 4, cols[0]);
    for (let i = 0; i <= 16; i++) { const x = X + d * Math.round(i * 0.7); L.row(x, Y - i, 2, cols[i > 12 ? 3 : 1]); if (i < 12) L.dot(x + (d < 0 ? 0 : 1), Y - i, cols[2]); }
    const gx = X + d * 8;
    L.row(gx - 4, Y - 12, 10, cols[0]); L.row(gx - 3, Y - 12, 8, cols[1]);
    // each time it tears, light runs up the blade and out to its guard
    const beat = this.n ? (this.t % IMPALE.every) / IMPALE.every : 1;
    if (beat < 0.6) { const j = Math.round(beat / 0.6 * 15), x = X + d * Math.round(j * 0.7); L.row(x - 2, Y - j, 6, SKF[4]); L.row(x - 1, Y - j - 1, 4, SKF[3]); L.row(x - 1, Y - j + 1, 4, SKF[3]); }
    L.row(gx - 3, Y - 13, 2, SKF[3]); L.row(gx + 3, Y - 13, 2, SKF[3]); L.dot(gx, Y - 12, SKF[beat < 0.6 ? 4 : 3]);
    L.end();
  }
}

// ---------------------------------------------------------------- Pack Hunter

// A wolf of shade that runs the way he dashed and bites the first thing it reaches. It is drawn like
// any wolf, but nothing can see it or hit it.
function dashWolf(p) {
  const ang = p.dashAng, dmg = wolfBite();
  if (!dmg) return;
  const w = makeMob('fangling', p.x + Math.cos(ang) * 64, p.y + Math.sin(ang) * 64, 'ally', 0);
  keepInRoom(w);
  w.state = 'chase'; w.t = 0; w.ang = w.rig.ang = w.lastAng = w.lungeAng = ang;
  w.rig.reset(w.x, w.y, ang);
  w.px = w.lx = w.x; w.py = w.ly = w.y; w.pz = 0;
  w.left = TN.wolf.reach; w.bitT = -1;
  w.gone_ = function () { this.dead = true; shadeBurst(this.x, this.y, 6, 34, this.r); };
  w.update = function (dt) {
    this.t += dt;
    const ox = this.x, oy = this.y;
    if (this.bitT >= 0) {
      if ((this.bitT += dt) > 0.2) { this.gone_(); return; }
    } else {
      const v = TN.wolf.speed * dt;
      this.x += Math.cos(ang) * v; this.y += Math.sin(ang) * v; this.left -= v;
      const x = this.x, y = this.y;
      keepInRoom(this);
      if (Math.random() < dt * 40) FX.flame(this.x + rand(-10, 10), this.y + rand(-4, 2), { h: rand(12, 22), w: rand(4, 7), life: 0.3 });
      const e = G.enemies.find(q => !q.dead && !q.hidden && (q.z || 0) <= 70 && p.canStepTo(q) && dist(this, q) < q.r + this.r + 12);
      if (e) {
        this.bitT = 0; this.state = 'lunge'; this.lungeDur = 0.3; this.t = 0.2; this.snapped = false;
        this.snap(this.x + Math.cos(ang) * (this.r + 12), this.y + Math.sin(ang) * (this.r + 12));
        Sfx.play('bite');
        if (e.takeHit(dmg * rand(0.93, 1.07), this, { ang, kb: 120, stagger: 2, tier: 2 }) === 'hit') FX.text(e.x, e.y, Math.round(dmg), '#c8b4ff', 13, e.r * 1.8 + 40);
      } else if (this.left <= 0 || Math.hypot(this.x - x, this.y - y) > 1) { this.gone_(); return; }
    }
    this.animate(dt, ox, oy, null);
  };
  G.phantoms.push(w);
}

// ---------------------------------------------------------------- Afterimage

// The hunter's own sprite in black flame: every colour he wears, on one dark ramp.
function shadePal() {
  if (HUNTER_PAL.SHADE) return 'SHADE';
  const ramp = ['#06030f', '#0f0926', '#1d1248', '#3a2488', '#7a58e0', '#b49cff'];
  const tone = h => { const [r, g, b] = hexRGB(h); return ramp[Math.min(5, Math.floor((r * 0.3 + g * 0.59 + b * 0.11) / 255 * 6.4))]; };
  const P = {}, A = HUNTER_PAL.A;
  for (const k in A) if (k !== 'R') P[k] = Array.isArray(A[k]) ? A[k].map(v => (typeof v === 'string' && v[0] === '#' ? tone(v) : v)) : typeof A[k] === 'string' && A[k][0] === '#' ? tone(A[k]) : undefined;
  for (const k in P) if (P[k] === undefined) delete P[k];
  HUNTER_PAL.SHADE = { ...P, iris: '#f0e6ff', soul: ['#4a2aa8', '#9a6cff', '#f0e6ff'], edgeGlow: '#8a5cff', ghost: '#6a48d8' };
  return 'SHADE';
}

// Left by a perfect dodge. Each attack he makes on something near enough, it makes too, a moment
// later and from the other side.
class Afterimage {
  constructor(p) {
    this.team = 'ally'; this.x = this.px = p.x; this.y = this.py = p.y; this.z = this.pz = 0; this.r = p.r;
    this.life = TN.after.life; this.left = TN.after.hits; this.queue = []; this.dead = false;
    this.state = 'move'; this.kind = ''; this.atk = null; this.t = 0; this.atkAng = this.thU = this.ang = p.thU;
    this.mv = { x: 0, y: 0 }; this.slashed = this.hitDone = false; this.from = null; this.to = null;
    this.rig = new Biped(this.x, this.y, this.thU);
    this.rig.t = clonePose(PP.guard);
    for (let i = 0; i < 8; i++) this.rig.update(STEP);
    shadeBurst(this.x, this.y, 8, 50);
  }
  leave() { if (!this.dead) { this.dead = true; shadeBurst(this.x, this.y, 10, 54); } }
  mark() {
    const P = G.player;
    let best = null, bd = TN.after.reach;
    for (const e of G.enemies) { const d = dist(P, e) - e.r; if (P.canStepTo(e) && d < bd) { bd = d; best = e; } }
    return best;
  }
  // The hunter has started an attack.
  follow(a, kind) {
    if (this.dead || this.left <= 0 || !['light', 'smash', 'riposte'].includes(kind) || !this.mark()) return;
    this.left--;
    this.queue.push({ a, kind, t: TN.after.lag });
  }
  begin({ a, kind }) {
    const P = G.player, e = this.mark();
    if (!e) return;
    const out = angTo(P, e), gap = e.r + (a.aoe ? 110 : a.through ? 130 : 46), to = { x: e.x + Math.cos(out) * gap, y: e.y + Math.sin(out) * gap, r: this.r };
    keepInRoom(to, 2);
    if (dist(this, to) > 40) {
      const from = { x: this.x, y: this.y }, dx = to.x - this.x, dy = to.y - this.y, face = angTo(to, e);
      shadeBurst(from.x, from.y, 5, 40);
      this.x = this.px = to.x; this.y = this.py = to.y;
      this.rig.warp(dx, dy, face);
      shadeRing(this.x, this.y, 34, 5);
    }
    this.atk = a; this.kind = kind; this.state = 'attack'; this.t = 0; this.slashed = this.hitDone = false; this.z = 0;
    this.atkAng = this.thU = angTo(this, e);
    this.from = { x: this.x, y: this.y };
    this.to = a.aoe ? { x: e.x - Math.cos(this.atkAng) * e.r, y: e.y - Math.sin(this.atkAng) * e.r } : null;
  }
  update(dt) {
    this.life -= dt;
    for (const q of this.queue) q.t -= dt;
    const a = this.atk, P = G.player;
    if (P.dead) { this.leave(); return; }
    if (this.queue.length && this.queue[0].t <= 0 && (this.state === 'move' || ['rec', 'done'].includes(this.phase()))) { this.begin(this.queue.shift()); } else if (this.state === 'attack') this.swing(dt, a, P);
    if (this.state === 'move' && !this.queue.length && (this.left <= 0 || this.life <= 0)) { this.leave(); return; }
    if (Math.random() < dt * 12) FX.flame(this.x + rand(-11, 11), this.y + rand(-4, 4), { z: this.z + rand(0, 40), h: rand(12, 24), w: rand(4, 7), life: 0.4, rise: 40 });
    const R = this.rig;
    R.x = this.x; R.y = this.y; R.z = this.z; R.vx = R.vy = 0; R.thU = this.ang = this.thU;
    R.t = this.state === 'attack' ? this.attackPose(clonePose(PP.guard)) : clonePose(PP.guard);
    R.update(dt);
  }
  swing(dt, a, P) {
    this.t += dt * P.aspd * P.haste;
    const T = atkTimes(a), ph = this.phase();
    if (a.move && ph === 'active') { const v = a.move * dt * P.aspd * P.haste / a.active; this.x += Math.cos(this.atkAng) * v; this.y += Math.sin(this.atkAng) * v; keepInRoom(this); }
    if (a.leap && this.to) {
      const k = clamp((this.t - T.h) / a.air, 0, 1), e = smooth(k);
      this.x = lerp(this.from.x, this.to.x, e); this.y = lerp(this.from.y, this.to.y, e);
      this.z = Math.sin(Math.PI * k) * a.height;
    } else this.z = a.hop ? Math.sin(Math.PI * clamp((this.t - T.air) / (a.active + a.rec * 0.5), 0, 1)) * a.hop : 0;
    if (!this.slashed && this.t >= T.air - this.lead(a)) {
      this.slashed = true;
      const S = SLASHES[a.id];
      if (S) FX.slash({ src: this, ang: this.atkAng, z: 38, r: (a.range || 120) * 0.85, ...S, cols: ['#05030f', '#3a1ea0', '#9a6cff', '#f0e6ff'], sweep: 0.06 });
    }
    if (!this.hitDone && this.t >= T.air + a.active * (a.hitAt || 0)) { this.hitDone = true; this.hit(a, P); }
    if (ph === 'done') { this.state = 'move'; this.z = 0; }
  }
  hit(a, P) {
    const f = this.from, shape = a.aoe ? Shape.circle(this.x, this.y, a.aoe) : a.through ? Shape.lane(f.x, f.y, this.atkAng, dist(f, this) + 60, a.lane) : a.span >= TAU - 0.01 ? Shape.circle(this.x, this.y, a.range) : Shape.cone(this.x, this.y, this.atkAng, a.span, a.range);
    const dmg = (this.kind === 'light' ? P.lightDmg(a.mult) : P.atkP * a.mult) * TN.after.k;
    let n = 0;
    if (a.aoe) { FX.ring(this.x, this.y, 30, a.aoe, '#8a6cff', 0.4, 10); FX.dust(this.x, this.y, 8, null, { speed: 220 }); Sfx.play('slam'); } else Sfx.play(this.kind === 'light' ? 'swing' : 'swingHeavy', 2);
    if (a.through) new Echo(shape, 0, {}, 0).show(false);
    for (const e of G.enemies) {
      if (e.dead || (e.z || 0) > 70 || !Shape.hits(shape, e)) continue;
      const q = dmg * rand(0.93, 1.07), ang = angTo(this, e), res = e.takeHit(q, this, { ang, kb: (a.kb || 110) * 0.5, tier: Math.min(2, a.tier || 1), stagger: (a.stagger || 1.5) * TN.after.k, echo: true });
      if (!res) continue;
      n++;
      FX.cut(e.x, e.y, e.isBoss ? 70 : 26, rand(-0.8, 0.8), 90, 3, { c: '#9a6cff', dark: '#0a0420' });
      if (res === 'hit') { FX.text(e.x, e.y, Math.round(q), '#c8b4ff', 13, e.r * 1.8 + 40); Sfx.play('impact', { tier: 1, big: !!e.isBoss, type: e.type }); }
    }
    if (n) feel(1, null);
  }
  drawGround() {}
  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J) return;
    const act = this.state === 'attack';
    renderBiped(ctx, J, shadePal(), { rig: this.rig, act: true, coil: false, cue: act ? this.atk.id + this.phase() + this.slashed : 'idle', alpha: this.life < 1 && !act ? 0.6 : 1, ...this.lit });
  }
}
for (const f of ['phase', 'lead', 'attackPose']) Afterimage.prototype[f] = Player.prototype[f];
