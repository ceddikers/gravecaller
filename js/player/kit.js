'use strict';
// The rest of the hunter's kit: where he stands against an enemy, the Riposte, his skills and the
// Authority gauge. Numbers are in data/skills.js, poses in anim/player-poses.js.

// A burst of black flame where something steps into or out of the dark.
function shadeBurst(x, y, n = 10, h = 54, r = 18) {
  for (let i = 0; i < n; i++) FX.flame(x + rand(-r, r), y + rand(-r, r) * 0.5, { h: rand(h * 0.55, h), w: rand(6, 11), life: rand(0.3, 0.6), rise: 50 });
  FX.bitBurst(x, y, h * 0.5, 10, { speed: 190, up: 220, cols: ['#f0e6ff', '#8a5cff', '#2a1478'] });
}
// Low flames round the feet of something about to move: its pose has to be seen. (None behind it: a
// flame is always drawn in front, and would climb up its back.)
function shadeRing(x, y, r, n = 7, h = 14) {
  for (let i = 0; i < n; i++) {
    const a = lerp(-0.35, Math.PI + 0.35, (i + rand(0.2, 0.8)) / n);
    FX.flame(x + Math.cos(a) * r, y + Math.sin(a) * r, { h: rand(h * 0.6, h), w: rand(4, 7), life: rand(0.14, 0.26), rise: 14 });
  }
  FX.bitBurst(x, y, 12, 8, { speed: 220, up: 90, cols: ['#f0e6ff', '#8a5cff', '#2a1478'] });
}
// Low flames along the floor between two points.
function shadeStreak(a, b) {
  const d = dist(a, b), n = Math.min(16, Math.ceil(d / 26));
  for (let i = 1; i < n; i++) { const k = i / n; FX.flame(lerp(a.x, b.x, k) + rand(-5, 5), lerp(a.y, b.y, k) + rand(-4, 4), { h: rand(12, 22), w: rand(4, 7), life: 0.2 + k * 0.25 }); }
}

Object.assign(Player.prototype, {
  tickKit(dt) {
    this.stepT -= dt; this.crownT -= dt;
    if (this.stepTo && (this.stepT <= 0 || this.stepTo.dead) && this.kind !== 'riposte') { this.stepT = 0; this.stepTo = null; }
    if ((this.authWin.t -= dt) <= 0) { this.authWin.t = AUTH.shadowTime; this.authWin.got = 0; }
  },

  // ------------------------------------------------------------------ position

  // Where he is standing against an enemy: 'back', 'front' or '' (its side).
  sideOf(e) {
    if (e.ang === undefined) return '';
    const off = Math.abs(angDiff(e.ang, angTo(e, this)));
    return off > BACK.arc ? 'back' : off < HEAD.arc ? 'front' : '';
  },

  // A hit from behind: a second, colder cut across the first, and a ring of its own.
  backMark(x, y, z, slant, tier) {
    FX.cut(x, y, z, slant + 0.9, 56 + tier * 16, 2.2, { c: '#8ff0ff', dark: '#062a4a', life: 0.2 });
    FX.bitBurst(x, y, z, 4 + tier, { speed: 260, up: 160, cols: ['#ffffff', '#8ff0ff', '#1a6cb0'] });
    Sfx.play('backHit');
  },

  // ------------------------------------------------------------------ Authority

  gainAuth(n) {
    if (!n || !hasCrown(G.save) || this.dead) return;
    const was = Math.floor(this.auth / AUTH.seg);
    this.auth = Math.min(AUTH.max, this.auth + n);
    if (Math.floor(this.auth / AUTH.seg) > was) { this.crownT = 0.7; Sfx.play('crown'); }
  },
  // Shadows add a little with each hit, up to a limit every few seconds.
  shadowHit() {
    const W = this.authWin, n = Math.min(AUTH.shadow, AUTH.shadowCap - W.got);
    if (n > 0) { W.got += n; this.gainAuth(n); }
  },

  // ------------------------------------------------------------------ stepping through the dark

  // Moves him without travelling: nothing on him is stretched, and he isn't drawn in between.
  warpTo(x, y, ang) {
    const from = { x: this.x, y: this.y }, dx = x - this.x, dy = y - this.y;
    shadeBurst(from.x, from.y);
    this.x = this.px = x; this.y = this.py = y; this.z = this.pz = 0;
    this.warped.x += dx; this.warped.y += dy;
    this.vx = this.vy = this.kx = this.ky = this.pvx = this.pvy = 0;
    this.thU = ang;
    this.rig.warp(dx, dy, ang);
    this.smear = [];
    shadeStreak(from, this);
    shadeRing(x, y, 40);
    FX.ring(x, y, 8, 46, '#8a5cff', 0.22, 5);
  },

  // A perfect dodge readies a Riposte on whoever attacked (or the nearest enemy, if it was something
  // thrown).
  armStep(src) {
    if (!hasStep(G.save)) return;
    let e = src && G.enemies.includes(src) && !src.dead ? src : null;
    if (!e) {
      let bd = RIPOSTE.reach;
      for (const q of G.enemies) { const d = dist(this, q); if (!q.dead && d < bd && this.canStepTo(q)) { bd = d; e = q; } }
    }
    if (e) { this.stepT = RIPOSTE.window; this.stepTo = e; this.stepN = tal('twin') ? 2 : 1; }
  },
  canStepTo(e) { return !e.dead && !e.hidden && !e.absent && (e.z || 0) <= 70 && !['dying', 'corpse', 'intro', 'spawn', 'turn2', 'turn3'].includes(e.state); },

  // Returns true if it happened. Otherwise the attack comes out as usual.
  riposte() {
    const e = this.stepTo;
    if (this.stepT <= 0 || !e || !this.canStepTo(e)) return false;
    // behind it, or as near to that as the walls allow
    const d = e.r + 64;
    let to = null;
    for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI]) {
      const a = e.ang + Math.PI + off, q = { x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, r: this.r }, x = q.x, y = q.y;
      keepInRoom(q, 2);
      if (!to || Math.hypot(q.x - x, q.y - y) < 4) to = q;
      if (Math.hypot(q.x - x, q.y - y) < 4) break;
    }
    if (Math.abs(to.y - e.y) < 8) to.y = e.y + 8;     // level with it, he is drawn in front
    this.warpTo(to.x, to.y, angTo(to, e));
    this.dashI = Math.max(this.dashI, 0.4);
    this.startAttack(RIPOSTE, 'riposte', true);
    this.stepTo = e; this.atkAng = this.thU;
    this.stepT = --this.stepN > 0 ? RIPOSTE.window + atkTimes(RIPOSTE).end / this.aspd / this.haste : 0;   // Twin Riposte: once more, from when this one ends
    Sfx.play('blink');
    return true;
  },

  // ------------------------------------------------------------------ skills

  useSkill(slot, moving) {
    const id = G.save.loadout[slot], S = id && SKILLS[id];
    const twin = id === 'shade' && twinStep();
    if (!S || !ownsSkill(G.save, id) || (twin ? this.shadeN < 1 : this.cd[id] > 0)) return;
    if ((this.mp < S.cost && !this.sunReady()) || (id === 'grave' && G.exam)) { Sfx.play('deny'); return; }   // (he takes an exam alone)
    this.mp -= this.gearSkill(S.cost);
    if (twin) this.shadeN--;
    if (G.run) (G.run.skillN = G.run.skillN || {})[id] = (G.run.skillN[id] || 0) + 1;   // (what he leans on: Red Vael reads it)
    if (this.cd[id] <= 0) this.cd[id] = S.cd * (1 - (typeof aspectOf === 'function' ? aspectOf('cd') : 0));   // (Aspects: shadows/aspects.js)
    this.bondSkill();
    this.gest = null; this.brakeT = 0; this.skidT = 0;
    if (id === 'rend') this.startAttack(REND, 'skill', moving);
    else if (id === 'vital') this.startAttack(VITAL, 'skill', moving);
    else if (id === 'toll') this.startAttack(KNELL, 'skill', moving);
    else if (id === 'trap') this.startAttack(TRAP, 'skill', true);
    else if (id === 'outcry') { this.startAttack(OUTCRY, 'skill', true); G.projectiles.push(new OutcryRay(this)); Sfx.play('thGather', 1); }
    else if (id === 'grave') { this.startAttack(GRAVE, 'skill', true); Sfx.play('graveHand'); Grave.gateFx(this); }
    else if (id === 'shade') {
      this.state = 'blink'; this.t = 0; this.blinked = false;
      this.z = 0; this.leap = null; this.stepIn = null;
      this.dashI = Math.max(this.dashI, BLINK.safe);
      Sfx.play('blink');
    } else if (id === 'cyclone') {
      this.state = 'spin'; this.t = 0; this.z = 0; this.leap = null; this.stepIn = null;
      // beats: how many it will last for; one hit in the middle of each
      this.spin = { slot, beats: CYCLONE.hits, cut: 0, hit: 0, out: 0 };
      this.spinFx();
    } else if (id === 'lunge') {
      this.state = 'rush'; this.t = 0; this.atkAng = this.aim;
      this.rushSet = new Set(); this.dashI = LUNGE.dur + LUNGE.after;
      Sfx.play('skill'); Sfx.play('dash');
      for (const a of G.allies) if (a.type === 'ashfang' && !a.dead) a.command(a.pickTarget(), 2);
    }
  },

  // What a blow does to the room itself. smash: to cages and sacs. whole: it goes straight through
  // silk, where a light attack takes three.
  strikeRoom(shape, a, smash = true, whole = smash) {
    for (const c of G.room.cages || []) if (Shape.hits(shape, c)) c.hit(a, smash);
    if (G.room.floor) Floor.struck(this, shape);   // (a quiet anchor on a dungeon floor)
    Web.cut(shape, whole);
    // a thread stuck to him is cut just ahead of him
    const b = G.boss;
    if (b && b.struck) b.struck(shape, whole);
    if (b && b.thread) {
      const q = angTo(this, b);
      if (Shape.hits(shape, { x: this.x + Math.cos(q) * 60, y: this.y + Math.sin(q) * 60, r: 20 })) b.cutThread(whole ? 3 : 1);
    }
  },

  // Wound up in silk: he can't do anything but fight his way out, a press at a time (or wait it out).
  snagged(n, most = 2.4) {
    if (this.wrap || this.dead) return;
    this.state = 'move'; this.buf = null; this.leap = null; this.stepIn = null; this.z = 0; this.vx = this.vy = this.kx = this.ky = 0;
    this.wrap = { n, max: n, q: new Snare(this, most) };
    G.projectiles.push(this.wrap.q);
    Sfx.play('matWrap');
  },
  struggle() {
    const w = this.wrap;
    w.n--; w.q.strands = Math.max(2, Math.ceil(6 * w.n / w.max));
    this.rig.flinch = 0.8;
    Sfx.play(w.q.snd || 'webCut', 0);
    FX.bitBurst(this.x, this.y, 40, 8, { speed: 190, up: 160, cols: w.q.cols || SILK_BITS });
    if (w.n <= 0) this.freed();
  },
  freed() {
    if (!this.wrap) return;
    const q = this.wrap.q;
    q.dead = true;
    this.wrap = null;
    FX.bitBurst(this.x, this.y, 30, 16, { speed: 260, up: 220, cols: q.cols || SILK_BITS });
    Sfx.play(q.snd || 'webCut', 3);
  },

  // Web Trap: a net of shade, thrown to the cursor.
  throwTrap() {
    const d = clamp(dist(this, this.aimPt), 60, TRAP.reach), q = { x: this.x + Math.cos(this.atkAng) * d, y: this.y + Math.sin(this.atkAng) * d, r: 20 };
    keepInRoom(q, 2);
    G.projectiles.push(new ShadeWeb(q.x, q.y, TRAP.r, TRAP.life, { fly: TRAP.fly, from: { x: this.x, y: this.y }, dmg: this.atkP * TRAP.mult * this.skillP }));
    Sfx.play('matNet');
  },

  // Toll: the blade goes into the floor, and the floor rings. The Warden's shadow answers it.
  toll() {
    const x = this.x + Math.cos(this.atkAng) * 26, y = this.y + Math.sin(this.atkAng) * 26;
    this.ringOut({ x, y, r: 36, far: KNELL.r, speed: KNELL.speed, w: 24, tall: 11 }, this.atkP * KNELL.mult * this.skillP, KNELL);
    const ring = G.projectiles[G.projectiles.length - 1];
    SkillFX.add('hours', x, y, { ring, at: 36, far: KNELL.r, life: 0.45, on: () => !ring.dead && G.projectiles.includes(ring) });
    SkillFX.sigil(x, y, 46, { life: 0.6, marks: 12, spin: 0.6 });
    SkillFX.add('bell', this.x, this.y, { life: 0.75 });
    FX.crack(x, y, 60);
    FX.ring(x, y, 10, 120, '#e4d8ff', 0.3, 6);
    FX.dust(x, y, 10, null, { speed: 240, size: 8, up: 120 });
    FX.bitBurst(x, y, 6, 18, { speed: 260, up: 300, cols: SHADE_COLS });
    Sfx.play('tollCast'); Cam.shake(7, 0.25);
    for (const a of G.allies) if (a.type === 'bell' && !a.dead) a.ringBy = G.simTime + 2.5;
  },
  // One of his own rings. Each enemy its crest passes is hit once.
  ringOut(o, dmg, a) {
    let first = null;
    if (a === KNELL) Web.cut(Shape.circle(o.x, o.y, o.far * 0.6));
    G.projectiles.push(new FloorRing({
      team: 'ally', ...o,
      blow: e => {
        if (this.dead || !this.strike(e, dmg, a, true)) return false;
        if (!first) { first = e; feel(a.tier, e); }
        return true;
      },
    }));
  },

  // Shade Step: he folds into the floor, and stands up out of it somewhere else.
  updateBlink(dt) {
    this.t += dt;
    if (!this.blinked) {
      this.thU = turnToward(this.thU, this.aim, 20 * dt);
      if (this.t < BLINK.sink) return;
      this.blinked = true;
      let d = Math.min(BLINK.range, Math.max(70, dist(this, this.aimPt)));
      // never out of the floor inside somebody: past them if the step reaches that far, short of them if not
      const c = Math.cos(this.aim), n = Math.sin(this.aim);
      if (!POS.off) for (let k = 0; k < 3; k++) {
        const e = [...G.enemies, ...G.allies].find(e => !e.dead && !e.hidden && !e.stone && e.state !== 'corpse' && (e.z || 0) < 70 && Math.hypot(this.x + c * d - e.x, this.y + n * d - e.y) < (e.r || 20) + this.r * 0.8);
        if (!e) break;
        const along = (e.x - this.x) * c + (e.y - this.y) * n, lat = -(e.x - this.x) * n + (e.y - this.y) * c, body = (e.r || 20) + this.r * 0.8 + POS.gap, h = Math.sqrt(Math.max(0, body * body - lat * lat));
        d = along + h <= BLINK.range + body ? along + h : Math.max(0, along - h);
      }
      const to = { x: this.x + c * d, y: this.y + n * d, r: this.r };
      keepInRoom(to, 2);
      if (!twinStep() || this.shadeN === 0) G.decoys.push(new Decoy(this));   // (Twin Step: the second charge leaves one)
      const was = { x: this.x, y: this.y }, pic = twinStep() ? shadeCopy(this.rig.spr) : null;
      this.warpTo(to.x, to.y, this.aim);
      this.stepFx(was, pic);
    }
    if (this.t >= BLINK.rise) { this.state = 'move'; this.chainT = this.pips > 0 ? 0.35 : 0; }
  },
  // (looks only) The floor opens where he goes in, and where he comes out. Twin Step: he leaves in
  // two halves, and two circles at his feet show which charge he has just used.
  stepFx(was, pic) {
    SkillFX.add('pool', was.x, was.y, { r: 46, life: 0.42, way: -1 });
    SkillFX.add('pool', this.x, this.y, { r: 52, life: 0.5 });
    SkillFX.add('tongues', this.x, this.y, { pts: [[-40, 2, 20, 0.02], [40, 2, 20, 0.02], [-26, 16, 13, 0.05], [26, 16, 13, 0.05]], life: 0.4 });
    if (!pic) return;
    SkillFX.add('split', was.x, was.y, { pics: [skfHalf(pic, -1), skfHalf(pic, 1)], life: 0.4 });
    for (let i = 0; i <= this.shadeN && i < 2; i++) SkillFX.sigil(this.x, this.y, 34 + i * 18, { life: 0.5, marks: 2, spin: i ? -5 : 5 });
  },
  blinkPose() {
    if (!this.blinked) return clonePose(PP.sink);
    return mixPose(PP.sink, PP.arise, easeOut(clamp((this.t - BLINK.sink) / 0.09, 0, 1)));
  },

  // Cyclone Cut: half a turn every beat, one hit in each. Holding the key buys another beat.
  updateSpin(dt) {
    const S = this.spin, C = CYCLONE;
    this.t += dt;
    this.atkAng = this.thU;     // his slashes turn with this
    if (S.out > 0) {
      S.out += dt;
      if (S.up) this.z = Math.sin(Math.PI * clamp(S.out / C.out, 0, 1)) * 16;
      if (S.out >= C.out) { this.z = 0; this.state = 'move'; this.chainT = this.pips > 0 ? 0.35 : 0; }
      return;
    }
    if (this.t >= S.beats * C.every) {
      const price = C.upkeep * C.every;
      if (this.heldSkill[S.slot] && this.mp >= price) { this.mp -= price; S.beats++; } else {
        S.out = dt;
        if (mutOf('cyclone') === 'B') { S.up = true; this.uproot(); }
        return;
      }
    }
    const pull = mutOf('cyclone') === 'A';
    if (pull) this.drag(dt);
    if (this.t >= S.cut * C.every) {
      const a = 1.45 - Math.PI * S.cut++;
      FX.slash({ src: this, ang: this.thU, z: 38, ...slashCols(), r: C.range * 0.85, a0: a, a1: a - Math.PI, tilt: 0.06, w: 40, sweep: C.every, life: 0.2, big: true });
      FX.dust(this.x, this.y, 2, null, { speed: 170, size: 7 });
      Sfx.play('spin', S.cut);
    }
    if (this.t >= (S.hit + 0.5) * C.every) {
      S.hit++;
      const shape = Shape.circle(this.x, this.y, C.range);
      let first = null;
      for (const e of G.enemies) {
        if (e.dead || (e.z || 0) > 70 || !Shape.hits(shape, e)) continue;
        if (this.strike(e, this.atkP * C.mult * this.skillP, pull ? { ...C, kb: 1, stagger: C.stagger + (e.isBoss || (e.def && (e.def.heavy || e.def.rooted)) ? 1 : 0) } : C, true)) first = first || e;   // (Whirl: a little more Stagger on what it can't drag)
      }
      this.strikeRoom(shape, C, false, true);
      if (first) feel(1, first);
    }
  },
  spinPose(base) {
    const S = this.spin, turn = -Math.PI;
    if (S.out > 0) {
      // the last half turn, if there is one left, then up out of it
      const k = clamp(S.out / CYCLONE.out, 0, 1), from = turn * S.beats, to = S.beats % 2 ? from + turn : from;
      const p = mixPose(S.up ? AP.RISING.F : AP.REAP.F, base, smooth(clamp((k - (S.up ? 0.65 : 0.45)) / (S.up ? 0.35 : 0.55), 0, 1)));
      p.spin = lerp(from, to, easeOut(Math.min(1, k / 0.7))); p.k = 1.8;
      if (Math.hypot(this.mv.x, this.mv.y) > 0) { p.st = null; p.feet = null; }
      return p;
    }
    const p = clonePose(AP.REAP.S);
    p.spin = turn * this.t / CYCLONE.every; p.k = 5;
    return p;
  },

  // What a Riposte would be on: a cold spearhead over it, for as long as it lasts.
  drawStepMark(ctx) {
    const e = this.stepTo;
    if (this.stepT <= 0 || !e || !this.canStepTo(e)) return;
    const L = PixLayer.begin(ctx), k = Math.min(1, this.stepT / RIPOSTE.window), X = Math.round(scrX(e.x, e.y) * ART_S);
    const top = e.rig && e.rig.spr && e.rig.spr.h ? e.rig.spr.oy : -30;
    const Y = Math.round(scrY(e.x, e.y, e.z || 0) * ART_S) + top - 14 - (Math.floor(G.time * 8) % 2);
    const line = packRGB(6, 8, 30), cols = ['#ffffff', '#8ff0ff', '#2f86f0'].map(h => packRGB(...hexRGB(h)));
    const half = j => (j < 4 ? j : Math.max(0, Math.round((13 - j) * 0.42)));
    for (let j = -1; j <= 14; j++) { const w = half(clamp(j, 0, 13)); L.row(X - w - 1, Y + j, w * 2 + 3, line); }
    for (let j = 0; j <= 13; j++) { const w = half(j); L.row(X - w, Y + j, w * 2 + 1, cols[j < 4 ? 1 : 2]); if (w > 0) L.row(X - w, Y + j, w, cols[j < 4 ? 0 : 1]); L.dot(X, Y + j, cols[0]); }
    // two wings that close in as the time runs out
    const g = 6 + Math.round(k * 9);
    for (const [o, c] of [[1, line], [0, 0]]) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (let q = 0; q < 2; q++) L.row(X + s * (g + i) - o, Y + 1 + i + q - (o ? 1 - q : 0) + (o && q ? 1 : 0), 1 + o * 2, c || cols[i < 2 ? 0 : i < 5 ? 1 : 2]);
    L.end();
  },
});

// ---------------------------------------------------------------- what Shade Step leaves behind

// His sprite as it was, cast in shade: the same pixels on a dark ramp, with lit edges.
function shadeCopy(st) {
  if (!st || !st.w) return null;
  const { w, h } = st, c = document.createElement('canvas');
  c.width = w * 4; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(st.c, 0, 0, w * 4, h, 0, 0, w * 4, h);
  const img = g.getImageData(0, 0, w * 4, h), px = new Uint32Array(img.data.buffer);
  const R = ['#06030f', '#0f0926', '#1d1248', '#3a2488', '#7a58e0'].map(q => packRGB(...hexRGB(q))), rim = packRGB(...hexRGB('#b49cff'));
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && img.data[(y * w * 4 + x) * 4 + 3] > 0;
  const out = new Uint32Array(px.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w * 4 + x, v = px[i];
      if (!(v >>> 24)) continue;
      const lum = ((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11) / 255;
      out[i] = !on(x, y - 1) || !on(x - 1, y) ? rim : R[Math.min(4, Math.floor(lum * 6))];
    }
    for (let x = w; x < w * 4; x++) out[y * w * 4 + x] = px[y * w * 4 + x];
  }
  img.data.set(new Uint8ClampedArray(out.buffer));
  g.putImageData(img, 0, 0);
  return { c, w, h, ox: st.ox, oy: st.oy, drawn: 1 };
}

class Decoy {
  constructor(p) {
    this.decoy = true; this.team = 'ally';
    this.x = p.x; this.y = p.y; this.z = 0; this.r = p.r; this.ang = p.thU;
    this.life = BLINK.life; this.dead = false; this.jolt = 0;
    this.burst = mutOf('shade') === 'A' ? p.atkP * BURST.mult * p.skillP : 0;
    this.rig = { spr: shadeCopy(p.rig.spr) };
  }
  // Nothing can end it early.
  takeHit(dmg, src, opts = {}) {
    if (this.dead || opts.hazard) return null;
    this.jolt = 0.16;
    FX.bitBurst(this.x, this.y, 30, 10, { ang: src ? angTo(src, this) : 0, speed: 240, up: 180, cols: ['#f0e6ff', '#8a5cff', '#2a1478'] });
    for (let i = 0; i < 4; i++) FX.flame(this.x + rand(-14, 14), this.y + rand(-6, 6), { z: rand(10, 40), h: rand(18, 34), w: rand(5, 8), life: 0.4 });
    return 'hit';
  }
  update(dt) {
    this.life -= dt; this.jolt -= dt;
    if (Math.random() < dt * 14) FX.flame(this.x + rand(-13, 13), this.y + rand(-5, 5), { z: rand(0, 46), h: rand(14, 28), w: rand(4, 7), life: 0.45, rise: 40 });
    if (this.burst && this.life < 0.5 && Math.random() < dt * 40) FX.flame(this.x + rand(-20, 20), this.y + rand(-8, 8), { h: rand(16, 34), w: rand(5, 8), life: 0.3, rise: 60 });
    if (this.burst && !this.warned && this.life < 0.5) { this.warned = true; SkillFX.sigil(this.x, this.y, BURST.r, { life: 0.12, marks: 10, spin: -4, open: 0.1, on: () => !this.dead && G.decoys.includes(this) }); }   // (looks only: how far it will reach)
    if (this.life <= 0) { this.dead = true; shadeBurst(this.x, this.y, 9, 50); if (this.burst) this.explode(); }
  }
  // Burst Decoy
  explode() {
    const shape = Shape.circle(this.x, this.y, BURST.r), P = G.player;
    let first = null;
    FX.ring(this.x, this.y, 20, BURST.r, '#8a6cff', 0.45, 12);
    FX.ring(this.x, this.y, 10, BURST.r * 0.6, '#f0e6ff', 0.25, 5);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = rand(0.35, 0.95) * BURST.r; FX.flame(this.x + Math.cos(a) * r, this.y + Math.sin(a) * r, { h: rand(34, 64), w: rand(8, 13), life: rand(0.35, 0.6) }); }
    FX.bitBurst(this.x, this.y, 30, 20, { speed: 380, up: 320, cols: SHADE_COLS });
    Sfx.play('burstDecoy'); Cam.shake(8, 0.3);
    SkillFX.add('pool', this.x, this.y, { r: 70, life: 0.5 });
    SkillFX.add('tongues', this.x, this.y, { pts: [...Array(15)].map((_, i) => { const a = i * 2.4, r = BURST.r * (0.28 + 0.62 * ((i * 7) % 15) / 15); return [Math.cos(a) * r, Math.sin(a) * r, 30 - r * 0.1, r * 0.0007]; }), life: 0.55 });
    SkillFX.shards(this.x, this.y, 40, 22, { speed: 420, up: 230, life: 0.5 });
    if (!P.dead) for (const e of G.enemies) if (!e.dead && (e.z || 0) <= 70 && Shape.hits(shape, e) && P.strike(e, this.burst, { id: 'BURST', echo: true, ...BURST }, true)) first = first || e;
    if (first) feel(BURST.tier, first);
  }
  drawGround() {}
  draw(ctx) {
    const st = this.rig.spr;
    if (!st) return;
    const li = (this.lit && this.lit.light) || {}, dx = this.jolt > 0 ? (Math.floor(this.jolt * 60) % 2 ? 1 : -1) / ART_S : 0;
    sprDraw(ctx, st, scrX(this.x, this.y) + dx, scrY(this.x, this.y), { alpha: this.life < 0.25 ? 0.5 : 1, rimL: (li.L || 0) * 0.5, rimR: (li.R || 0) * 0.5 });
  }
}

// A web of his own on the floor. With dmg it is a trap: it catches each enemy that touches it once.
// Without, it slows whatever is standing on it (slow), and staggers a boss (stagger, a second).
class ShadeWeb {
  constructor(x, y, r, life, o = {}) { Object.assign(this, { x, y, z: 0, r, life, t: 0, fly: 0, dead: false, done: new Set(), tick: 0, light: [60, 40, 120], seed: Math.floor(rand(999)), ...o }); }
  update(dt) {
    const P = G.player, was = this.t;
    this.t += dt;
    if (was < this.fly && this.t >= this.fly) { Sfx.play('webCut', 2); FX.ring(this.x, this.y, 20, this.r, '#8a6cff', 0.35, 7); FX.bitBurst(this.x, this.y, 6, 16, { speed: 240, up: 120, cols: SHADE_COLS }); if (this.dmg) SkillFX.add('tongues', this.x, this.y, { pts: [...Array(12)].map((_, i) => [Math.cos(i / 12 * TAU) * this.r * 0.95, Math.sin(i / 12 * TAU) * this.r * 0.95, 10 + (i % 2) * 4, i * 0.014]), life: 0.5 }); }
    if (this.t < this.fly) return;
    if (this.t > this.fly + this.life || P.dead) { this.dead = true; FX.bitBurst(this.x, this.y, 4, 12, { speed: 120, up: 120, cols: SHADE_COLS }); if (this.dmg && !P.dead) SkillFX.sigil(this.x, this.y, this.r, { life: 0.4, shut: true, marks: 12 }); return; }
    const shape = Shape.circle(this.x, this.y, this.r);
    for (const e of [...G.enemies]) {
      if (e.dead || e.hidden || (e.z || 0) > 40 || e.state === 'corpse' || !Shape.hits(shape, { x: e.x, y: e.y, r: e.r * 0.4 })) continue;
      if (!this.dmg) { if (!e.isBoss) { e.webT = G.simTime + 0.1; e.webK = this.slow; } continue; }
      if (this.done.has(e) || !P.strike(e, this.dmg, { ...TRAP, echo: true }, true)) continue;
      const first = !this.done.size;
      SkillFX.add('cinch', this.x, this.y, { e, r: this.r, life: 0.32 });
      this.done.add(e);
      feel(TRAP.tier, e);
      Sfx.play('matWrap');
      if (!e.dead && !e.isBoss && !(e.def && (e.def.heavy || e.def.rooted))) G.projectiles.push(new Snare(e, TRAP.bind));
      if (first) for (const a of G.allies) if (a.type === 'matron' && !a.dead) matronCome(a, e);
    }
    // (a boss on it: a little at a time, for as long as it stays)
    this.tick += dt;
    if (this.stagger && this.tick >= 0.25) {
      this.tick -= 0.25;
      const b = G.boss;
      if (b && !b.down && !b.hidden && !b.staged && (b.z || 0) < 40 && b.addStagger && Shape.hits(shape, { x: b.x, y: b.y, r: b.r * 0.4 })) b.addStagger(this.stagger * 0.25);
    }
  }
  draw() {}
  drawMark(ctx) {
    const L = PixLayer.begin(ctx), k = this.fly ? Math.min(1, this.t / this.fly) : Math.min(1, this.t / 0.15), left = this.fly + this.life - this.t, N = 12, from = this.from || this;
    const z = k < 1 && this.from ? Math.sin(Math.PI * k) * 90 : 0, r = this.r * (0.25 + 0.75 * k) * ART_S, X = scrX(lerp(from.x, this.x, k), 0) * ART_S, Y = scrY(0, lerp(from.y, this.y, k), z) * ART_S;
    if (left < 1 && Math.floor(left * 10) % 3 === 0) { L.end(); return; }
    const at = (i, f) => { const a = (i + hash2(this.seed, modp(i, N)) * 0.4) / N * TAU; return [X + Math.cos(a) * r * f, Y + Math.sin(a) * r * f * TILT]; };
    L.oval(X, Y, r * 0.96, r * 0.96 * TILT, packRGB(40, 22, 120, 70));
    for (const [dy, c] of [[1, packRGB(10, 4, 32, 230)], [0, packRGB(150, 116, 255)]]) for (let i = 0; i < N; i++) {
      const [ex, ey] = at(i, 1);
      L.line(X, Y + dy, ex, ey + dy, c);
      for (const f of [0.3, 0.56, 0.8, 1]) { const a = at(i, f), b = at(i + 1, f), mx = (a[0] + b[0]) / 2 + (X - (a[0] + b[0]) / 2) * 0.09, my = (a[1] + b[1]) / 2 + (Y - (a[1] + b[1]) / 2) * 0.09; L.line(a[0], a[1] + dy, mx, my + dy, c); L.line(mx, my + dy, b[0], b[1] + dy, c); }
    }
    for (let i = 0; i < N; i++) { const [ex, ey] = at(i, 1); L.dot(Math.round(ex), Math.round(ey), packRGB(240, 230, 255)); }
    L.oval(X, Y, 2, 1.5, packRGB(240, 230, 255));
    L.end();
  }
}
