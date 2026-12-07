'use strict';
// The rank exams. A fight against someone as strong as whoever faces it, so his levels and his gear
// make no difference; only how well he fights does. He brings one boss shadow at most. He can try as often as he likes.
//
// Passing raises his rank, which opens that rank's gates, and adds a Command point.
//
// For D rank, he faces Rourke (boss/rourke.js) in his street; for C rank, Eschar (boss/eschar.js) in its field.
// The Measure, below (the hunter's own shape in pale stone, using his own sword, in the measuring hall), was the
// D-rank exam until Rourke took its place. It is kept for any exam that has no boss of its own.

const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
const rankOf = s => RANKS[s.rank || 0];
// again: what its button says once it's passed, if it can be taken again. boss: who it's against, if not the Measure.
// art: the look of the boss's room. leave: what the button to walk out says
const EXAMS = {
  D: { rank: 1, name: 'D-RANK EXAM', place: 'THE HOLLOW STREET', boss: 'rourke', art: 'street', again: 'FACE ROURKE AGAIN', leave: 'LEAVE THE STREET', open: s => s.clears > 0, gates: ['chapel', 'hall'] },
  C: { rank: 2, name: 'C-RANK PROMOTION', place: 'THE LAST FIELD', done: 'PROMOTED', boss: 'eschar', again: 'FACE ESCHAR AGAIN', open: s => !!(s.bosses.thole && s.bosses.thole.clears), gates: ['garden'] },
  B: { rank: 3, name: 'B-RANK PROMOTION', place: 'THE READING HALL', done: 'PROMOTED', boss: 'mage', art: 'reading', again: 'FACE THE ARCHMAGE AGAIN', open: s => !!(s.bosses.demon && s.bosses.demon.clears), gates: [] },
};
// The exam waiting for this hunter, if there is one. If not, one he has passed that can be taken again.
// The one boss shadow he may bring into an exam (the user, 2026-12-07: "you can use one boss shadow in rank ups cause
// thats the point of the game"): his lead if it is a boss shadow, else the first boss shadow he has out.
function examShadow(s) {
  const boss = sh => sh && sh.deployed && SHADOW_DEFS[sh.type] && SHADOW_DEFS[sh.type].boss, lead = leadOf(s.shadows);
  return boss(lead) ? lead : s.shadows.find(boss) || null;
}
const examFor = s => Object.keys(EXAMS).find(k => EXAMS[k].rank === (s.rank || 0) + 1 && EXAMS[k].open(s)) || Object.keys(EXAMS).find(k => EXAMS[k].again && EXAMS[k].rank === s.rank) || null;
const examPast = (s, k) => (s.rank || 0) >= EXAMS[k].rank;

const EXAM_ROOM = { W: 1600, H: 1500, art: 'measure', pit: true, waves: [] };
const examRoom = id => (EXAMS[id].boss ? { W: 1600, H: 1500, art: EXAMS[id].art || 'field', boss: EXAMS[id].boss, waves: [] } : EXAM_ROOM);
const MEAS = {
  hp: 112, hit: 0.74,  // its health is this many times the hunter's attack; how hard its blows are overall
  speed: 235, near: 120, far: 210, seals: 3, rest: [0.95, 0.75, 0.6], sealT: 1.7, down: 2.6, guard: 1.3,
  cols: ['#0c1830', '#4a78c0', '#a8dcff', '#ffffff'],
};

// a: which of his attacks it is. tell: the warning. dmg: a share of the hunter's health. step: how far
// it comes forward as it strikes. rec: how long it is open afterwards. shove: how far it throws the hunter.
// shape(m): the warning, and what it hits.
const MEASURES = {
  cut1: { a: 0, tell: 0.56, dmg: 0.1, step: 70, rec: 0.1, shape: m => Shape.cone(m.x, m.y, m.atkAng, 1.9, 128) },
  cut2: { a: 1, tell: 0.46, dmg: 0.1, step: 70, rec: 0.1, shape: m => Shape.cone(m.x, m.y, m.atkAng, 1.9, 128) },
  cut3: { a: 2, tell: 0.5, dmg: 0.13, step: 80, rec: 0.3, shape: m => Shape.cone(m.x, m.y, m.atkAng, 2.5, 138) },
  stab: { a: 3, tell: 0.55, dmg: 0.15, step: 110, rec: 0.35, shape: m => Shape.lane(m.x, m.y, m.atkAng, 215, 54) },
  heavy: { s: 0, tell: 0.7, dmg: 0.2, step: 90, rec: 0.75, blue: true, shove: 500, shape: m => Shape.cone(m.x, m.y, m.atkAng, 1.5, 178) },
  reap: { s: 2, tell: 0.66, dmg: 0.17, step: 0, rec: 0.55, shape: m => Shape.circle(m.x, m.y, 158) },
  rend: { rend: true, tell: 0.62, dmg: 0.14, step: 0, rec: 0.22, len: 620, w: 84, shape(m) { return Shape.lane(m.x, m.y, m.atkAng, this.len, this.w); } },
  grave: { s: 4, tell: 1.25, dmg: 0.24, step: 0, rec: 0.9, r: 140, ring: 0.13, shove: 500, shape(m) { return Shape.circle(m.to.x, m.to.y, this.r); } },
  sever: { sever: true, tell: 0.7, dmg: 0.2, step: 430, rec: 0.4, shove: 500, shape: m => Shape.lane(m.x, m.y, m.atkAng, 470, 88) },
};
const MEASURE_SETS = [
  [['cut1', 'cut2'], ['heavy'], ['cut1', 'cut2', 'cut3'], ['reap']],
  [['grave'], ['rend', 'rend', 'stab'], ['heavy'], ['cut1', 'cut2', 'reap'], ['grave'], ['cut1', 'cut2', 'cut3', 'stab']],
  [['sever', 'sever'], ['cut1', 'cut2', 'cut3', 'heavy'], ['grave', 'reap'], ['rend', 'rend', 'rend', 'sever'], ['heavy'], ['cut1', 'reap', 'stab']],
];

// The hunter's colours moved onto one pale ramp.
function measurePal() {
  if (HUNTER_PAL.MEASURE) return 'MEASURE';
  const ramp = ['#101830', '#2c3c64', '#54709c', '#86a8c8', '#c4e0ee', '#ffffff'];
  const tone = h => { const [r, g, b] = hexRGB(h); return ramp[Math.min(5, Math.floor((r * 0.3 + g * 0.59 + b * 0.11) / 255 * 5.4 + 0.5))]; };
  const P = {}, A = HUNTER_PAL.A;
  for (const k in A) if (k !== 'R') { if (Array.isArray(A[k])) P[k] = A[k].map(v => (typeof v === 'string' && v[0] === '#' ? tone(v) : v)); else if (typeof A[k] === 'string' && A[k][0] === '#') P[k] = tone(A[k]); }
  HUNTER_PAL.MEASURE = { ...P, eye: '#4c6088', iris: '#5fe2ff', soul: ['#1c6fe0', '#8ff0ff', '#ffffff'], edgeGlow: '#8ff0ff', ghost: '#a8dcff' };
  return 'MEASURE';
}

class Measure {
  constructor(x, y) {
    this.team = 'foe'; this.type = 'measure'; this.measure = true;
    this.x = this.px = x; this.y = this.py = y; this.z = this.pz = 0; this.r = 18;
    this.def = { s: 1.2, heavy: true, armor: true };       // it can't be thrown or dragged
    this.maxHp = this.hp = Math.round(G.player.atkP * MEAS.hp);
    this.ang = this.atkAng = this.thU = Math.PI / 2;
    this.state = 'intro'; this.t = 0; this.at = 0; this.atk = null; this.kind = ''; this.move = null;
    this.mv = { x: 0, y: 0 }; this.vx = this.vy = 0; this.kx = this.ky = 0;
    this.slashed = this.struck = false; this.hits = new Set(); this.from = null; this.to = null;
    this.seals = 0; this.queue = []; this.set = 0; this.wait = 0.5; this.side = 1; this.sideT = 1.5;
    this.stagger = 0; this.flash = 0; this.dead = false; this.fade = 1; this.smear = [];
    this.rig = new Biped(x, y, this.thU);
    this.rig.t = clonePose(PP.guard);
    for (let i = 0; i < 8; i++) this.rig.update(STEP);
    this.rig.onStep = (ft, sp) => { if (sp > 180) FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 5, life: 0.35 }); };
  }
  get down() { return this.state === 'down' || this.state === 'dying'; }
  get safe() { return ['intro', 'seal', 'dying', 'gone'].includes(this.state); }
  // for things thrown by it
  get hue() { return ['#8ff0ff', '#ffffff', '#0c1830']; }
  get haste() { return 1; }
  go(s) { this.state = s; this.t = 0; }
  // Who it is after: a shade he left behind, or where he was last seen, before the hunter himself.
  get prey() {
    const P = G.player, shade = G.decoys.find(q => !q.dead);
    return shade || (P.unseenT > 0 && P.lastSeen) || P;
  }

  // ---- what it does

  next() {
    if (!this.queue.length) {
      const S = MEASURE_SETS[this.seals];
      this.queue = [...S[this.set++ % S.length]];
    }
    this.begin(this.queue.shift());
  }
  begin(name) {
    const M = this.move = MEASURES[name], P = this.prey, L = LONGSWORD;
    this.mvName = name;
    const base = M.rend ? REND : M.sever ? SEVER : M.s !== undefined ? L.smashes[M.s] : L.lights[M.a];
    // his own attack, with a wind-up long enough to read. A leap's warning is its crouch and its jump
    const air = base.leap ? 0.62 : 0;
    this.atk = { ...base, wind: M.tell - air, hold: 0, air, rec: M.rec + 0.24, apex: !!base.leap, height: 128 };
    this.kind = M.a !== undefined ? 'light' : 'smash';
    this.go('attack'); this.at = 0; this.slashed = this.struck = this.done = this.glint = false; this.hits.clear();
    this.atkAng = angTo(this, P);
    this.from = { x: this.x, y: this.y };
    this.to = { x: P.x, y: P.y, r: this.r };
    if (base.leap) {
      const d = Math.min(430, dist(this, P)), a = this.atkAng;
      this.to.x = this.x + Math.cos(a) * d; this.to.y = this.y + Math.sin(a) * d;
      keepInRoom(this.to, 4);
    }
    Sfx.play(M.blue ? 'counterTell' : 'measure');
  }
  strikeAt() { return atkTimes(this.atk).air; }

  hit(shape, dmg, o = {}) {
    const P = G.player;
    let hurt = false;
    for (const t of [P, ...G.decoys]) {
      if (t.dead || this.hits.has(t) || !Shape.hits(shape, t)) continue;
      const r = t.takeHit(P.maxHp * dmg * MEAS.hit, this, { ang: this.atkAng, kb: 200, counterable: !!this.move.blue, shove: this.move.shove, ...o });
      if (r) this.hits.add(t);
      if (r === 'hit') hurt = true;
    }
    return hurt;
  }
  land() {
    const M = this.move;
    if (M.rend) {
      Sfx.play('skill');
      const m = this, ang = this.atkAng, look = new Rend(0, 0, ang, 0, { cols: MEAS.cols, glow: '#8ff0ff' });
      G.projectiles.push({
        team: 'foe', x: this.x, y: this.y, ox: this.x, oy: this.y, z: 0, d: 30, t: 0, dead: false, hits: new Set(), light: [110, 170, 220],
        lane(a, b) { return Shape.lane(this.ox + Math.cos(ang) * a, this.oy + Math.sin(ang) * a, ang, Math.max(1, b - a), M.w); },
        update(dt) {
          this.t += dt; this.d += 820 * dt;
          this.x = this.ox + Math.cos(ang) * this.d; this.y = this.oy + Math.sin(ang) * this.d;
          const P = G.player;
          if (!P.dead && !this.hits.has(P) && Shape.hits(this.lane(Math.max(0, this.d - 46), this.d + 8), P) && P.takeHit(P.maxHp * M.dmg * MEAS.hit, m, { ang, kb: 200 })) this.hits.add(P);
          if (this.d > M.len || Math.hypot(this.x - PIT.cx, this.y - PIT.cy) > PIT.R + 10) { this.dead = true; FX.bitBurst(this.x, this.y, 30, 14, { speed: 220, up: 120, cols: MEAS.cols.slice(1).reverse() }); }
        },
        drawMark(ctx) { if (this.d < M.len) Shape.draw(ctx, this.lane(Math.max(0, this.d - 46), M.len), 1); },
        draw(ctx) { look.x = this.x; look.y = this.y; look.life = 1 - this.t; look.draw(ctx); },
      });
      return;
    }
    if (M.ring) {
      this.z = 0;
      FX.ring(this.x, this.y, 30, M.r, '#8ff0ff', 0.45, 12); FX.crack(this.x, this.y, M.r * 0.8);
      FX.dust(this.x, this.y, 16, null, { speed: 300, size: 9, up: 110 });
      Sfx.play('slam'); Cam.shake(9, 0.3);
      // and the blow runs on out along the floor: to be dashed through
      const dmg = M.ring, m = this;
      G.projectiles.push(new FloorRing({
        team: 'foe', x: this.x, y: this.y, r: M.r + 24, far: 560, speed: 330, cols: ['#ffffff', '#a8dcff', '#4a78c0', '#182848'], light: [110, 170, 220],
        blow: t => t.takeHit(G.player.maxHp * dmg * MEAS.hit, m, { ang: angTo(m, t), kb: 160 }),
      }));
    }
  }

  // ---- each step

  update(dt) {
    this.t += dt; this.flash -= dt; this.sideT -= dt;
    this.x += this.kx * dt; this.y += this.ky * dt;
    const kd = Math.exp(-9 * dt), P = G.player, T = this.prey;
    this.kx *= kd; this.ky *= kd;
    if (this.state !== 'down') this.stagger = Math.max(0, this.stagger - 2 * dt);
    let wx = 0, wy = 0;
    switch (this.state) {
      case 'intro':
        this.thU = turnToward(this.thU, angTo(this, P), 5 * dt);
        if (this.t > 2) { G.lockInput = false; Stage.letterbox(false); this.go('move'); Sfx.intensity(true); }
        break;
      case 'move': {
        const a = angTo(this, T), d = dist(this, T);
        this.thU = turnToward(this.thU, a, 8 * dt);
        if (P.dead) break;
        if (this.sideT <= 0) { this.side = -this.side; this.sideT = rand(1.1, 2.2); }
        const c = Math.cos(a), n = Math.sin(a);
        if (d > MEAS.far) { wx = c; wy = n; } else if (d < MEAS.near) { wx = -c * 0.6; wy = -n * 0.6; } else { wx = -n * this.side * 0.45; wy = c * this.side * 0.45; }
        this.wait -= dt;
        // it comes to you before it starts, unless what it is starting reaches that far
        const far = ['rend', 'grave', 'sever'].includes(this.queue[0] || MEASURE_SETS[this.seals][this.set % MEASURE_SETS[this.seals].length][0]);
        if (this.wait <= 0 && (d < 230 || far || this.wait < -1.6)) this.next();
        break;
      }
      case 'attack': this.swing(dt); break;
      case 'seal':
        this.thU = turnToward(this.thU, angTo(this, P), 5 * dt);
        if (this.t > MEAS.sealT) { this.wait = 0.4; this.queue = []; this.set = 0; this.go('move'); }
        break;
      case 'down':
        if (this.t > MEAS.down) { this.wait = 0.5; this.queue = []; this.go('move'); }
        break;
      case 'dying':
        this.fade = clamp(1 - (this.t - 1.5) / 0.9, 0, 1);
        if (this.t > 0.9 && this.fade > 0 && Math.random() < dt * 70) FX.bit(this.x + rand(-16, 16), this.y + rand(-8, 8), { z: rand(4, 80), vx: rand(-20, 20), vy: rand(-10, 10), vz: rand(60, 190), grav: -60, drag: 0.6, life: rand(0.6, 1.3), cols: ['#ffffff', '#a8dcff', '#4a78c0'] });
        if (this.t > 2.6) { this.go('gone'); this.hidden = true; examPassed(); }
        break;
    }
    if (this.state !== 'attack') this.z = this.z < 0.5 ? 0 : chase(this.z, 0, 22, dt);
    const acc = 9;
    this.vx = chase(this.vx, wx * MEAS.speed, acc, dt); this.vy = chase(this.vy, wy * MEAS.speed, acc, dt);
    if (this.state === 'move') { this.x += this.vx * dt; this.y += this.vy * dt; } else this.vx = this.vy = 0;
    // bodies don't overlap
    if (!P.dead && !P.passing && !this.hidden && this.z < 40 && P.z < 40 && !(this.state === 'attack' && this.move.sever)) {
      const d = dist(this, P), min = this.r + P.r;
      if (d > 0 && d < min) { const k = (min - d) / d; this.x += (this.x - P.x) * k; this.y += (this.y - P.y) * k; }
    }
    keepInRoom(this, 4);
    this.animate(dt);
  }

  swing(dt) {
    const M = this.move, a = this.atk, T = atkTimes(a), P = this.prey, was = this.at;
    this.at += dt;
    const t = this.at, lock = T.air - 0.22;
    if (a.leap) {
      const k = clamp((t - T.h) / a.air, 0, 1), e = smooth(k);
      if (k > 0 && was <= T.h) { Sfx.play('dash'); FX.dust(this.x, this.y, 8, null, { speed: 130 }); }
      if (k > 0 && k < 1) { this.x = lerp(this.from.x, this.to.x, e); this.y = lerp(this.from.y, this.to.y, e); this.z = Math.sin(Math.PI * k) * a.height; }
      this.atkAng = angTo(this.from, this.to);
    } else if (t < lock) this.atkAng = turnToward(this.atkAng, angTo(this, P), 7 * dt);
    if (!this.glint && t >= lock) {
      this.glint = true;
      const b = hunterBlade(this.rig.J), o = M.blue ? { c: '#6ab8ff', dark: '#0a1030', life: 0.26 } : { c: '#ffffff', dark: '#1c3050', life: 0.2 };
      FX.cut(b.tip.x, b.tip.y, b.tip.u, 0, 60, 3, o); FX.cut(b.tip.x, b.tip.y, b.tip.u, Math.PI / 2, 40, 2.4, o);
    }
    this.thU = turnToward(this.thU, this.atkAng, 30 * dt);
    if (M.blue && t < T.air && Math.random() < dt * 30) FX.bit(this.x + rand(-18, 18), this.y + rand(-10, 10), { z: rand(4, 70), vz: 110, life: 0.4, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
    if (!this.slashed && t >= T.air - this.lead(a)) {
      this.slashed = true;
      const S = SLASHES[a.id];
      if (S && !M.sever) FX.slash({ src: this, ang: this.atkAng, z: 38, r: (a.range || 120) * 0.95, ...S, cols: MEAS.cols, sweep: 0.06 });
      Sfx.play(this.kind === 'light' ? 'swing' : 'swingHeavy', 1);
      this.mark = M.shape(this);
      this.sx = this.x; this.sy = this.y;
      if (M.sever) { this.sev = 0; Sfx.play('sever'); FX.dust(this.x, this.y, 10, this.atkAng + Math.PI, { speed: 240 }); }
    }
    if (this.slashed && t < T.act + (M.sever ? 0.06 : 0)) {
      // the step in, and the blow: it hits exactly where the warning was
      if (M.step) { const v = M.step / (a.active + this.lead(a)); this.x += Math.cos(this.atkAng) * v * dt; this.y += Math.sin(this.atkAng) * v * dt; }
      if (t >= T.air) {
        if (!this.done) { this.done = true; this.land(); }
        if (!M.rend && this.hit(this.mark, M.dmg)) Sfx.play('impact', { tier: 3 });
      }
    }
    if (M.sever && was < T.act && t >= T.act) for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5; FX.cut(lerp(this.sx, this.x, k), lerp(this.sy, this.y, k), 26 + (i % 3) * 12, Math.atan2(Math.sin(this.atkAng) * TILT, Math.cos(this.atkAng)) + (i % 2 ? 0.5 : -0.5), 150, 5, { life: 0.24, c: '#a8dcff', dark: '#0c1830' }); }
    if (t < T.end) return;
    this.z = 0;
    if (this.queue.length) this.begin(this.queue.shift());
    else { this.wait = MEAS.rest[this.seals]; this.go('move'); }
  }

  // ---- being hit

  takeHit(dmg, src, opts = {}) {
    if (this.dead || this.safe) return null;
    const P = G.player, front = Math.abs(angDiff(this.ang, angTo(this, P)));
    if (this.state === 'attack' && this.move.blue && this.at < this.strikeAt() + 0.04 && src === P && opts.counter && front < MEAS.guard) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); feel(5, this);
      FX.ring(this.x, this.y, 20, 220, '#6ab8ff', 0.5, 10);
      FX.burst(this.x, this.y, 22, '#9fd0ff', { z: 60, speed: 420, life: 0.6 });
      P.gainAuth(AUTH.counter);
      dmg *= 1.5; this.fall();
    } else if (this.down) dmg *= 1.3;
    this.flash = 0.08;
    const a = opts.ang || 0, kb = Math.min(160, (opts.kb || 100) * 0.4);
    if (this.state !== 'attack' || !this.move.sever) { this.kx = Math.cos(a) * kb; this.ky = Math.sin(a) * kb; }
    this.rig.flinch = Math.max(this.rig.flinch, this.state === 'attack' ? 0.3 : 0.8);
    FX.bitBurst(this.x, this.y, 46, 3 + (opts.tier || 1) * 2, { ang: a, speed: 240, up: 180, cols: ['#ffffff', '#a8dcff', '#4a78c0'] });
    // a seal breaks at each third of its health, and the last one ends it
    const left = this.maxHp * (1 - (this.seals + 1) / MEAS.seals);
    this.hp = Math.max(left, this.hp - dmg);
    if (this.hp <= left + 0.01) { this.breakSeal(); return 'hit'; }
    if (this.state !== 'down') { this.stagger += opts.stagger || 1.5; if (this.stagger >= 100) this.fall(); }
    return 'hit';
  }
  fall() {
    this.stagger = 0; this.queue = []; this.z = 0;
    this.go('down');
    Sfx.play('thud', 1);
  }
  breakSeal() {
    this.seals++; this.queue = []; this.z = 0; this.stagger = 0;
    for (const q of G.projectiles) if (q.team === 'foe') q.dead = true;
    G.exam.lit = this.seals; G.exam.litT = G.time;
    Sfx.play('seal', this.seals); feel(this.seals >= MEAS.seals ? 6 : 4, this);
    FX.ring(this.x, this.y, 20, 320, '#8ff0ff', 0.7, 12); FX.ring(this.x, this.y, 10, 200, '#ffffff', 0.4, 6);
    FX.bitBurst(this.x, this.y, 50, 34, { speed: 420, up: 320, life: 0.9, cols: ['#ffffff', '#a8dcff', '#4a78c0'] });
    if (this.seals < MEAS.seals) { this.go('seal'); return; }
    this.go('dying'); this.hits.clear(); G.lockInput = true;
    Sfx.intensity(false);
  }

  // ---- how it looks

  animate(dt) {
    const R = this.rig, st = this.state, vx = (this.x - (this.lx ?? this.x)) / dt, vy = (this.y - (this.ly ?? this.y)) / dt;
    this.lx = this.x; this.ly = this.y;
    R.x = this.x; R.y = this.y; R.z = this.z; R.thU = this.ang = this.thU;
    R.vx = st === 'move' ? this.vx : Math.hypot(vx, vy) < 900 ? vx * 0.3 : 0; R.vy = st === 'move' ? this.vy : Math.hypot(vx, vy) < 900 ? vy * 0.3 : 0;
    const g = Math.cos(TAU * R.phase), a = R.amp, k = smooth(clamp(Math.hypot(this.vx, this.vy) / RUN_SPEED, 0, 1)), base = mixPose(PP.guard, PP.run, k * 0.8);
    base.hL.f -= g * 9 * a; base.hR.f += g * 5 * a;
    if (st === 'attack') { this.mv.x = this.mv.y = 0; const t = this.t; this.t = this.at; R.t = this.attackPose(base); this.t = t; }
    else if (st === 'intro') R.t = this.t < 0.7 ? clonePose(PP.guard) : clonePose(PP.point);
    else if (st === 'seal') R.t = this.t < MEAS.sealT * 0.7 ? clonePose(PP.kneel) : base;
    else if (st === 'down' || st === 'dying' || st === 'gone') R.t = clonePose(this.t < 0.2 ? PP.hurt : PP.kneel);
    else R.t = base;
    R.update(dt);
  }
  drawGround(ctx) {
    if (this.state !== 'attack' || !this.move) return;
    const T = atkTimes(this.atk);
    if (this.at < T.air) Shape.draw(ctx, this.slashed ? this.mark : this.move.shape(this), clamp(this.at / T.air, 0, 1), this.move.blue ? '90,170,255' : undefined);
  }
  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J || this.hidden) return;
    const act = this.state !== 'move', blue = this.state === 'attack' && this.move.blue && this.at < this.strikeAt();
    renderBiped(ctx, J, measurePal(), {
      rig: this.rig, act: true, coil: false, cue: this.state === 'attack' ? this.atk.id + this.phaseAt() + this.slashed : this.state + (act && this.t > 0.7),
      alpha: this.fade, tint: this.flash > 0 ? { color: '#ffffff', a: Math.min(0.7, this.flash * 9) } : blue ? { color: '#4aa8ff', a: 0.1 + Math.abs(Math.sin(this.at * 22)) * 0.3 } : null, ...this.lit,
    });
  }
  phaseAt() { const t = this.t; this.t = this.at; const p = this.phase(); this.t = t; return p; }
}
for (const f of ['phase', 'lead', 'attackPose']) Measure.prototype[f] = Player.prototype[f];

// The three seals let into the floor. Each lights as it is broken.
function drawExamSeals(ctx) {
  const E = G.exam;
  if (!E.foe) return;
  const L = PixLayer.begin(ctx), t = Math.floor(G.time * 10);
  for (let i = 0; i < MEAS.seals; i++) {
    const a = PIT_BACK + (i - 1) * 0.62, x = PIT.cx + Math.cos(a) * 470, y = PIT.cy + Math.sin(a) * 470, on = i < E.lit, fresh = on && i === E.lit - 1 ? clamp(1 - (G.time - E.litT) / 0.8, 0, 1) : 0;
    const cols = on ? [packRGB(143, 240, 255, 255), packRGB(255, 255, 255, 255), packRGB(74, 120, 192, 255)] : [packRGB(74, 96, 136, 190), packRGB(110, 136, 176, 190), packRGB(40, 54, 84, 190)];
    for (const [r, c] of [[62 + fresh * 40, cols[0]], [57, cols[2]], [34, cols[0]]]) Water.oval(L, x, y, r, 0, c, 0);
    // a triangle between the rings, turning slowly once it is lit
    const turn = on ? G.time * 0.5 : 0, P = k => [Math.round((x + Math.cos(turn + PIT_BACK + k * TAU / 3) * 56) * ART_S), Math.round((y + Math.sin(turn + PIT_BACK + k * TAU / 3) * 56) * TILT * ART_S)];
    for (let k = 0; k < 3; k++) { const [x0, y0] = P(k), [x1, y1] = P(k + 1), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let q = 0; q <= n; q++) L.dot(Math.round(lerp(x0, x1, q / n)), Math.round(lerp(y0, y1, q / n)), cols[(q + t * (on ? 1 : 0)) % 9 < 2 ? 1 : 0]); }
    if (on && Math.random() < 0.12) FX.bit(x + rand(-50, 50), y + rand(-30, 30), { z: 2, vz: rand(40, 130), grav: -20, life: rand(0.5, 1), cols: ['#ffffff', '#8ff0ff', '#4a78c0'] });
  }
  L.end();
}

// ---------------------------------------------------------------- the hall

function setupMeasure(room) {
  room.cages = []; room.torches = [];
  for (const a of [-1.3, -0.45, 0.45, 1.3]) room.torches.push(pitTorch(PIT_BACK + a));
  for (const a of [-2.5, -1.85, 1.85, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
  const p = G.player, m = new Measure(PIT.cx, PIT.cy + 60);
  G.exam.lit = 0; G.exam.foe = m; G.exam.passed = false;
  G.enemies.push(m);
  p.potions = 0;
  G.lockInput = true; Stage.letterbox(true);
}

function startExam(id) {
  G.exam = { id, lit: 0, litT: 0, foe: null, passed: false };
  startRun();
}
function endExam() { G.exam = null; Hub.enter('status'); }

function examPassed() {
  const E = EXAMS[G.exam.id], s = G.save;
  if (G.player.dead) return;
  G.exam.passed = true;
  G.exam.spoils = G.boss ? spoils(s, G.boss) : [];
  // his best time against a boss is kept, whether or not he has beaten it before. Nothing is kept from the boss lab
  if (E.boss && !G.lab) { const was = s.bosses[E.boss] || { clears: 0, best: null }, t = G.run.time; G.exam.time = t; G.exam.best = was.best === null || t < was.best; s.bosses[E.boss] = { clears: was.clears + 1, best: G.exam.best ? t : was.best }; G.exam.first = !was.clears; G.exam.xp = bossXp(E.boss, G.exam.first); gainXp(G.exam.xp); if (G.toast) { G.exam.note = G.toast.text; G.toast = null; } writeSave(); }   // (a new skill is said in the window, not over it)
  G.exam.up = s.rank < E.rank && !G.lab;
  // once only
  if (G.exam.up) {
    G.exam.opened = E.gates.filter(id => !gateOpen(s, id));
    s.rank = E.rank; s.command++;
    writeSave();
  } else G.exam.opened = [];
  Sfx.play('rankUp');
  G.sub = 'passed'; G.lockInput = true; Stage.letterbox(false);
}

function drawExamPassed() {
  const E = EXAMS[G.exam.id], w = 560, h = 356, x = (VW - w) / 2, y = 170, s = G.save;
  box(0, 0, VW, VH, 'rgba(2,6,20,0.55)');
  drawSpoils(G.exam.spoils, x + w + 16, y, 270);
  panel(x, y, w, h, G.exam.up ? E.done || E.name + ' PASSED' : 'DEFEATED AGAIN');
  if (G.exam.time !== undefined) txt(`TIME  ${fmtTime(G.exam.time)}${G.exam.up ? '' : G.exam.best ? '   A NEW BEST' : `   BEST  ${fmtTime(s.bosses[E.boss].best)}`}${G.exam.xp ? `   +${G.exam.xp} XP${G.exam.first ? `  (FIRST KILL × ${FIRST_KILL})` : ''}` : ''}`, VW / 2, y + 246, 13, '#ffd75a', 'center', 600, 2);
  if (G.exam.note) txt(G.exam.note, VW / 2, y + 270, 12, '#cfeaff', 'center', 700, 1);
  if (!G.exam.up) {
    txt(RANKS[s.rank], VW / 2, y + 160, 72, '#8ff0ff', 'center', 800);
    if (btn(VW / 2 - 125, y + h - 72, 250, 46, 'RETURN HOME')) endExam();
    return;
  }
  txt(RANKS[E.rank - 1], VW / 2 - 110, y + 150, 72, '#5c6c94', 'center', 800);
  for (let i = 0; i < 5; i++) diamond(VW / 2 - 36 + i * 18, y + 126, 3, Math.floor(G.time * 8) % 5 === i ? '#ffffff' : '#5fd0ff');
  txt(RANKS[E.rank], VW / 2 + 110, y + 150, 72, '#8ff0ff', 'center', 800);
  txt(`COMMAND ${s.command - 1}  TO  ${s.command}`, VW / 2, y + 194, 15, '#e4d8ff', 'center', 700, 2);
  const names = (G.exam.opened || []).map(id => GATES[id].name.toUpperCase());
  if (names.length) txt(`${names.length > 1 ? 'GATES' : 'GATE'} OPEN:  ${names.join('  AND  ')}`, VW / 2, y + 222, 13, '#ffd75a', 'center', 600, 1);
  if (btn(VW / 2 - 125, y + h - 72, 250, 46, 'RETURN HOME')) {
    const first = (G.exam.opened || [])[0];
    if (first) G.gate = first;
    endExam();
  }
}

// Its name and health, and the seals still to break.
function drawMeasureBar(m) {
  if (m.state === 'intro' || m.state === 'gone') return;
  const bw = 460, bx = VW / 2 - bw / 2, by = 44;
  txt('THE MEASURE', VW / 2, by - 10, 15, '#e4f6ff', 'center', 700, 5, 'line');
  bar(bx, by, bw, 14, m.hp / m.maxHp, '#8fb8e0');
  for (let i = 1; i < MEAS.seals; i++) box(bx + Math.round(bw * i / MEAS.seals / 2) * 2, by, 2, 14, '#04050f');
  bar(bx + 90, by + 22, bw - 180, 6, m.stagger / 100, m.down ? '#ffffff' : '#ffd75a');
  for (let i = 0; i < MEAS.seals; i++) diamond(VW / 2 + (i - 1) * 28, by + 46, 4, '#8ff0ff', '#4a6088', i < m.seals ? 1 : 0, '#10182c');
}
