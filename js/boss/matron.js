'use strict';
// Matron Silk: the third gate's boss (docs/plan/03-bosses.md section 6).
//
// The floor is hers. Webs stay where she lays them: the hunter runs slower on one, her thread drags
// harder, and she can pluck them all at once. Whatever she does, she does better on silk and worse on
// stone, so every fight with her is about which of the two is under each of you. The webs themselves
// are in world/web.js, and her body is in boss/matron-model.js.

const MATRON = {
  hp: 21000, r: 60, speed: 250, might: 2.0,
  // how much bigger her blows (and their marks) are than they were (bigger() in framework.js). Webs, nets
  // and sacs keep the size they are drawn at, and lines that run to the wall still stop there
  reach: 1.18,
  // combos: a move followed by another in its set rests only this much of its recovery (her last move
  // in a set always rests in full). then: the pause between them. grit: how much of each blow's Stagger she feels
  link: 0.5, then: 0.1, grit: 0.65,
  moves: {
    // her front legs, one after the other, then both. n: how many, by act (a broken leg
    // takes one off). plant: she stops coming closer this long before each, so its mark is never late
    stabs: { tell: 0.72, next: 0.74, last: 1.05, lock: 0.3, plant: 0.5, n: [5, 6, 7], step: 290, reach: [95, 240], r: 66, rBig: 108, dmg: 17, dmgBig: 25, rec: 0.9 },
    // a line of silk that stays
    spit: { tell: 1.12, next: 0.85, lock: 0.36, w: 66, dmg: 15, rec: 0.75, fan: 0.52 },
    // a thread, and whoever it sticks to is reeled in. slow, fast: on stone, on silk. far: it snaps
    pull: { tell: 1.12, lock: 0.34, len: 640, w: 48, dmg: 8, hp: 3, slow: 115, fast: 235, most: 4.4, far: 600, near: 165, rec: 1.1 },
    bite: { tell: 0.6, lock: 0.24, span: 1.35, r: 225, dmg: 27, rec: 0.85 },
    // the blue flash
    lunge: { tell: 0.78, lock: 0.3, len: 540, w: 104, dur: 0.3, dmg: 21, rec: 0.95 },
    // up out of sight; her shadow follows; and down. On silk she is up again at once
    drop: { climb: 0.75, again: 0.4, track: 1.15, lock: 0.55, speed: 580, fall: 0.16, r: 150, dmg: 29, n: [2, 3, 4], silk: 0.4, spring: 0.45, splay: 2.2, rec: 0.85 },
    pluck: { tell: 1.55, dmg: 22, rec: 0.95, least: 5 },
    net: { tell: 1.45, lock: 0.6, r: 160, far: 620, dmg: 11, patch: 130, rec: 0.85 },
    // behind her
    barbs: { tell: 0.85, span: 2.3, r: 290, dmg: 18, rec: 0.7 },
    brood: { tell: 2.1, n: [5, 6, 7], most: 9 },
    // New. All eight legs drawn in under her, a hop, and every needle down at once in a ring round her:
    // in under her belly, or out past her feet. coil: how long she gathers. r0, r: the ring. A broken
    // front leg leaves a gap (gap, in radians) where it would have come down. at: how far into the ring the
    // needles go in (the floor breaks out from there). slam: she stays down on them; rec: then pulls them out
    cage: { tell: 1.3, coil: 0.3, lock: 0.42, r0: 132, r: 238, at: 34, gap: 0.86, dmg: 26, slam: 0.3, rec: 1.25 },
    // New. She rears and spits gobs of venom high, one after another; each comes down where the hunter
    // was standing as she threw it, and (wound in silk) leaves a patch of web. n: how many, by act.
    // every: between throws. fly: how long each is up (its mark is down all that time)
    // New in v0.36.0 (docs/plan/10): four moves about what she is: silk, keeping what she catches, eight legs.
    // Cradle: she wraps one of his shadows in a hanging sac. It is out of the fight until he cuts it down (an attack
    // beside it) or the silk gives (hold). With no shadow out she nets him as before.
    cradle: { tell: 1.3, lock: 0.4, r: 120, hold: 9, cut: 140, rec: 0.9 },
    // Tightrope: one taut line through him to the wall (dmg, w); then she runs it, a stab at each mark along it
    // (n, every, r, stab); then she plucks it and the whole line snaps (pluck: its warning, width and blow)
    rope: { tell: 1.2, lock: 0.36, w: 62, dmg: 13, n: 4, apart: 170, every: 0.36, r: 78, stab: 17, pluck: [0.75, 112, 21], rec: 1.05 },
    // The Loom: four threads laid side by side (apart, w, dmg), then she darts across them (dart: warning, width, blow)
    loom: { tell: 1.4, lock: 0.5, apart: 150, w: 54, dmg: 14, dart: [0.8, 104, 22], run: 0.24, rec: 1.05 },
    // Empty Dress: her shed skin is left standing, reared as if to stab, its eyes dark; she is overhead, and comes down
    // on him (track, lock, fall and r as a drop). Act III
    dress: { tell: 1.55, lock: 0.5, speed: 620, fall: 0.16, r: 150 },
    venom: { tell: 0.8, n: [3, 4, 5], every: 0.42, fly: 1.25, r: 80, dmg: 17, patch: 62, rec: 1.45 },
  },
  // (Outside the Red Hollow not all of these come at once: MOVE_DEAL in framework.js holds some back to later acts, and her
  // four from v0.36.0 until she has been beaten once.)
  acts: [
    { name: 'The Larder', gate: 0.62, slow: 9, sets: [['stabs'], ['spit'], ['drop'], ['cage'], ['rope'], ['lunge'], ['spit', 'stabs'], ['venom'], ['loom'], ['cradle'], ['pull'], ['spit3', 'cage'], ['pluck'], ['net', 'venom'], ['drop', 'lunge'], ['brood', 'stabs', 'cage'], ['spit', 'pull'], ['net', 'pluck'], ['stabs', 'drop', 'venom']] },
    { name: 'The Net', gate: 0.26, slow: 9, sets: [['drop', 'cage'], ['net', 'stabs'], ['cradle', 'stabs'], ['loom', 'lunge'], ['venom', 'pluck'], ['spit3', 'pull'], ['lunge', 'stabs', 'cage'], ['brood', 'drop'], ['rope', 'cage'], ['spit', 'venom', 'pluck'], ['stabs', 'lunge'], ['net', 'drop'], ['cage', 'venom'], ['pull', 'stabs'], ['spit3', 'pluck', 'lunge'], ['drop', 'spit', 'venom']] },
    { name: 'The Hunt', gate: 0, slow: 7, sets: [['stabs', 'lunge'], ['drop', 'stabs'], ['dress'], ['rope', 'lunge'], ['cage', 'lunge', 'bite'], ['lunge', 'lunge', 'bite'], ['venom', 'drop'], ['dress', 'bite'], ['pluck', 'stabs'], ['drop', 'lunge'], ['bite', 'stabs', 'cage'], ['pull', 'lunge'], ['lunge', 'drop', 'venom']] },
  ],
  gap: [[0.3, 0.55], [0.25, 0.45], [0.2, 0.35]],
  // New: once the great web is up (from her second act), venom drips from it on to where the hunter is standing,
  // every so often while she is close in or striking (a Stray, framework.js). every: how often, by act
  drip: { every: [null, [2.6, 3.6], [2.1, 3]], with: ['idle', 'stabs', 'bite', 'barbs', 'spit', 'net', 'cage', 'venom', 'lunge', 'recover'], r: 62, wait: 1.2, dmg: 14, patch: 40 },
  // the great web, drawn in round you. from, to: where its edge starts and how far it gets.
  // torn, shut: where it stays afterwards, if she was stopped or wasn't
  weave: { time: 7.5, to: 190, torn: 480, shut: 410, tell: 1.5, dmg: 36, hang: 44 },
};
const MAT_COLS = { edge: '#ff5c96', pale: '#ffe4ee', dark: '#1a0814', gore: ['#ffd4e4', '#ff5c96', '#701038'] };

// An egg sac hung in the wall. Three blows or one finisher burst it before it can hatch.
class EggSac {
  constructor(ang, up) {
    this.ang = ang; this.up = up;
    const p = pitPoint(ang, 24);
    this.x = p.x; this.y = p.y; this.r = 44;
    this.state = 'shut'; this.t = 0; this.hp = 3; this.shake = 0; this.warm = 0;
  }
  get usable() { return this.state === 'shut'; }
  rattle() { this.state = 'stir'; this.t = 0; }
  update(dt) {
    this.t += dt;
    this.warm = chase(this.warm, this.state === 'stir' ? 1 : 0, 4, dt);
    this.shake = this.state === 'stir' ? Math.sin(this.t * 46) * 2.6 : chase(this.shake, 0, 10, dt);
    if (this.state === 'stir' && Math.random() < dt * 9) Sfx.play('matSkitter');
  }
  hit(a, smash) {
    if (this.state !== 'shut' && this.state !== 'stir') return false;
    this.hp -= smash ? 3 : 1; this.shake = 6;
    Sfx.play('matWeb', 1);
    FX.bitBurst(this.x, this.y, this.up, 8, { speed: 200, up: 160, cols: SILK_BITS });
    if (this.hp <= 0) this.burst();
    return true;
  }
  burst() {
    this.state = 'gone'; this.t = 0; this.shake = 0;
    Sfx.play('sacBurst');
    FX.bitBurst(this.x, this.y, this.up, 26, { speed: 340, up: 260, life: 0.8, cols: MAT_COLS.gore });
    FX.bitBurst(this.x, this.y, this.up, 14, { speed: 220, up: 220, cols: SILK_BITS });
  }
  draw(g) {
    const key = this.state + Math.round(this.shake) + '|' + Math.round(this.warm * 4) + (this.warm > 0.5 ? Math.floor(G.time * 8) % 2 : 0), st = this.spr = this.spr || {};
    if (st.key !== key) { st.key = key; this.paint(st); }
    const p = pitPoint(this.ang, 1);
    sprDraw(g, st, scrX(p.x, p.y) + this.shake, scrY(p.x, p.y, 0));
  }
  drawEyes(g) {
    if (this.warm < 0.05) return;
    const p = pitPoint(this.ang, 4), x = scrX(p.x, p.y), y = scrY(p.x, p.y, this.up);
    g.save(); g.globalCompositeOperation = 'lighter';
    glow(g, x, y, 70, MAT_COLS.edge, 0.5 * this.warm * (0.8 + Math.sin(G.time * 16) * 0.2));
    g.restore();
  }
  paint(st) {
    const U = Math.round(this.up * ART_S), gone = this.state === 'gone', hot = this.warm > 0.15, beat = this.warm > 0.5 && Math.floor(G.time * 8) % 2;
    prBegin(-30, -U - 44, 30, 8);
    const C = ['#1c1022', '#3c2c46', '#64526e', '#8e7c98', '#c4b4cc'].map(PK), E = (hot ? ['#4c0c30', '#8c1c54', '#d83c84', '#ff8cb8'] : ['#2a1830', '#4c3450', '#745470', '#a88098']).map(PK), arc = v => Math.sqrt(Math.max(0, 1 - v * v));
    // the threads it hangs in
    for (const [x, z] of [[-24, 30], [-15, 38], [0, 42], [14, 37], [24, 27], [-22, -14], [21, -16]]) { prPart(); prLine({ x: x * 0.2, y: -U - z * 0.2 }, { x, y: -U - z }, C[Math.abs(x) > 18 ? 2 : 3]); }
    prPart();
    if (gone) {
      // what is left of it: rags, and the dark inside
      for (let y = -15; y <= 19; y++) {
        const w = Math.round((y < 2 ? arc((y - 2) / 18) * 12 : 12 - (y - 2) * 0.5) - (hash2(y, 3) > 0.6 ? 2 : 0));
        for (let x = -w; x <= w; x++) if (y < 4 || hash2((x + 40) >> 2, 9) > (y - 4) / 17) prDot({ x, y: y - U }, C[Math.abs(x) > w - 2 || y < -12 || (y >= 4 && modp(x, 4) === 0) ? 3 : y < 4 ? 0 : 1]);
      }
    } else {
      // a net full of eggs, hung from the wall: each one round, and packed against the next
      const big = beat ? 1 : 0, edge = y => arc((y - 2) / (19 + big)) * (13.5 + big) * (1 + y * 0.006);
      for (let y = -18 - big; y <= 21 + big; y++) { const w = Math.round(edge(y)); for (let x = -w; x <= w; x++) prDot({ x, y: y - U }, C[Math.abs(x) >= w - 1 || y > 19 ? 1 : 0]); }
      for (let j = -3; j <= 4; j++) for (let i = -3; i <= 3; i++) {
        const ex = i * 5.4 + (j & 1) * 2.7 + (hash2(i, j, 3) - 0.5) * 1.2, ey = j * 4.8 + (hash2(i, j, 4) - 0.5) * 1.2, r = 2.5 + hash2(i, j, 5) * 0.7;
        if (Math.abs(ex) > edge(ey) - 2.4 || Math.abs(ey - 2) > 17) continue;
        for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (Math.hypot(x, y) <= r) prDot({ x: Math.round(ex) + x, y: Math.round(ey) + y - U }, E[clamp(Math.round(1.8 - x * 0.45 - y * 0.6 - Math.abs(ex / 13) * 1.2 - (hash2(i, j, 6) > 0.7 ? 1 : 0)), 0, 3)]);
      }
      // the net, drawn tight over them
      for (let y = -18; y <= 21; y++) { const w = Math.round(edge(y)); for (let x = -w; x <= w; x++) if (modp(x * 0.8 + y * 0.6, 9) < 0.8 || modp(x * 0.8 - y * 0.6, 9) < 0.8) prDot({ x, y: y - U }, C[x < -w * 0.1 ? 4 : 3]); }
      for (let i = -2; i <= 2; i++) prLine({ x: i * 2, y: -U - 16 }, { x: i * 5, y: -U - 24 }, C[4]);
    }
    sprKeep(st, true, null);
  }
}

// Her Arise (see ariseStep): start: seconds past 2.85 before she climbs (a willing one first unfolds); up: climbing
// her thread; down: coming down the other; keep: until her legs are over his shadow (the word lands).
const MAT_RISE = { start: c => (c && c.willing ? 1.1 : 0.25), up: 0.6, down: 1.4, get keep() { return this.up + this.down + 0.5; } };

class Matron {
  constructor(x, y) {
    this.isBoss = true; this.team = 'foe'; this.type = 'matron'; this.name = 'MATRON SILK'; this.nameAt = 2.6;
    this.x = x; this.y = y; this.z = 0; this.r = MATRON.r;
    this.maxHp = this.hp = MATRON.hp;
    this.ang = Math.PI / 2; this.aim = this.ang;
    this.state = 'intro'; this.t = 0; this.did = {};
    this.act = 1; this.setIdx = 0; this.queue = []; this.loops = 0; this.enrage = 0; this.gapT = 1;
    this.stagger = 0; this.flash = 0; this.stutter = 0; this.downT = 0; this.hurtT = 0; this.hitS = 0; this.hitF = 0;
    this.parts = bossParts({ legR: 800, legL: 800, spin: 900 });
    this.shapes = []; this.next = null; this.n = 0; this.N = 0; this.T = 1; this.locked = false; this.drops = 0; this.behindT = 0;
    this.thread = null; this.check = null; this.bare = false; this.heat = 1; this.dark = 0; this.full = 1; this.hidden = false; this.planted = {};
    this.tgt = null; this.dead = false; this.log = [];
    this.rig = KITS.matron.rig(x, y, this.ang);
    this.rig.onStep = (ft, sp) => { if (this.hidden || this.z > 10) return; if (Math.random() < 0.6) Sfx.play('matStep'); if (Math.random() < 0.4) FX.dust(ft.x, ft.y, 1, null, { speed: 50, size: 5, life: 0.3 }); };
    this.lx = x; this.ly = y;
    if (isRed()) MatRed.init(this);   // (the Red Hollow: boss/matron-red.js)
  }

  get down() { return ['down', 'splay', 'dying', 'corpse'].includes(this.state); }
  get head() { const J = this.rig.J; return J ? { x: J.O.x + J.bF.x * 46, y: J.O.y + J.bF.y * 46 } : { x: this.x, y: this.y }; }
  get dmgMult() { return MATRON.might * MatRed.might(this) * (1 + this.enrage * 0.1); }
  get staged() { return ['intro', 'weaveGo', 'weave', 'turn3', 'dying', 'corpse'].includes(this.state); }
  light() { return { col: this.red ? MatRed.light() : [255, 110, 160], a: (this.hidden ? 0 : 0.28 + this.heat * 0.07) * (1 - this.dark), r: 300 }; }

  // ------------------------------------------------------------ choreography

  nextSet() { this.queue = nextSetOf(this, (this.red ? MAT_RED_ACTS : MATRON.acts)[this.act - 1], 4); }
  legs() { return (this.parts.legR.broken ? 0 : 1) + (this.parts.legL.broken ? 0 : 1); }

  startMove(m) {
    this.choose();
    this.log.push({ m, t: G.run.time });
    if (this.log.length > 10) this.log.shift();
    const M0 = MATRON.moves, spin = this.parts.spin.broken;
    // what she can't do without her spinnerets, or with nothing to do it with
    if (spin && ['spit', 'spit3', 'net'].includes(m)) m = 'stabs';
    if (spin && m === 'pull') m = 'lunge';
    if (m === 'pluck' && Web.w && Web.w.knots.length < M0.pluck.least && Web.w.rim >= PIT.R) m = spin ? 'bite' : 'spit3';
    if (m === 'net' && dist(this, this.target()) > M0.net.far) m = 'drop';
    if (m === 'brood') {
      this.sac = G.room.cages.filter(c => c.usable).sort((a, b) => dist(a, this) - dist(b, this))[0];
      if (!this.sac || G.enemies.length > M0.brood.most) m = 'drop'; else { this.go('brood'); this.sac.rattle(); Sfx.play('matCall'); return; }
    }
    if (spin && ['rope', 'loom'].includes(m)) m = 'stabs';
    if (m === 'dress' && this.act < 3) m = 'drop';
    if (m === 'cradle') {
      // the nearest shadow that is not already hanging
      const held = new Set(G.projectiles.filter(q => q instanceof Cradle && !q.dead).map(q => q.e));
      this.cr = G.allies.filter(a => !a.dead && !a.temp && !held.has(a)).sort((a, b) => dist(a, this) - dist(b, this))[0] || null;
      if (!this.cr || spin) m = spin ? 'bite' : 'net';
    }
    if (m === 'stabs' && !this.legs()) m = 'bite';
    this.begin(m);
  }
  begin(m) {
    if (this.red && MatRed.begin(this, m)) return;   // (Red: her own moves, and her old ones done differently)
    const M0 = MATRON.moves;
    this.n = 0; this.N = 1; this.locked = false; this.next = null; this.planted = {};
    switch (m) {
      case 'stabs': this.N = Math.max(2, M0.stabs.n[this.act - 1] - (2 - this.legs())); this.side = this.parts.legR.broken ? -1 : this.parts.legL.broken ? 1 : pick([-1, 1]); this.T = M0.stabs.tell; Sfx.play('matHiss'); break;
      case 'spit': case 'spit3': this.N = m === 'spit3' ? 3 : 1; this.order = m === 'spit3' ? shuffled([-1, 0, 1]) : [0]; this.base = angTo(this, this.target()); this.T = M0.spit.tell; Sfx.play('matGather'); m = 'spit'; break;
      case 'drop': this.drops = M0.drop.n[this.act - 1]; this.climbT = M0.drop.climb; this.go('climb'); Sfx.play('matClimb'); return;
      case 'pluck': this.T = M0.pluck.tell; this.cut = M0.pluck.dmg; Web.strum(this.x, this.y, this.T); Sfx.play('matStrum'); break;
      case 'lunge': this.T = M0.lunge.tell; Sfx.play('counterTell'); Sfx.play('matHiss'); break;
      case 'net': this.T = M0.net.tell; Sfx.play('matGather'); break;
      case 'pull': this.T = M0.pull.tell; Sfx.play('matGather'); break;
      case 'bite': this.T = M0.bite.tell; Sfx.play('matHiss'); break;
      case 'barbs': this.T = M0.barbs.tell; Sfx.play('matRustle'); break;
      case 'cage': this.T = M0.cage.tell; Sfx.play('matRustle'); Sfx.play('matHiss'); break;
      case 'venom': this.N = M0.venom.n[this.act - 1]; this.T = M0.venom.tell; Sfx.play('matGather'); break;
      case 'cradle': this.T = M0.cradle.tell; Sfx.play('matGather'); break;
      case 'rope': this.T = M0.rope.tell; this.ph = 0; this.base = angTo(this, this.target()); Sfx.play('matGather'); break;
      case 'loom': this.T = M0.loom.tell; this.ph = 0; this.loomS = Math.random() < 0.5 ? -0.5 : 0.5; this.base = angTo(this, this.target()); Sfx.play('matGather'); Sfx.play('matRustle'); break;
      case 'dress': this.T = M0.dress.tell; this.dp = { x: this.x, y: this.y }; this.husk = true; this.drops = 1; Sfx.play('matHiss'); break;
    }
    this.go(m);
    this.aimNow();
  }
  // Where her blow will land, until her aim locks.
  aimNow() {
    const M0 = MATRON.moves, q = this.target(), a = angTo(this, q), d = dist(this, q), c = Math.cos, s = Math.sin;
    switch (this.state) {
      case 'stabs': { this.aim = a; this.shapes = [this.spot(this.n)]; break; }
      case 'spit': { const k = this.order[this.n]; this.aim = this.N > 1 ? this.base + k * M0.spit.fan : a; this.shapes = [this.strand(this.aim)]; this.next = this.n + 1 < this.N ? this.strand(this.base + this.order[this.n + 1] * M0.spit.fan) : null; break; }
      case 'pull': { this.aim = a; const wall = pitRay(this.x, this.y, a, 0) - 50; this.shapes = [this.grow(Shape.lane(this.x + c(a) * 50, this.y + s(a) * 50, a, Math.min(M0.pull.len, wall), M0.pull.w), wall)]; break; }
      case 'bite': this.aim = a; this.shapes = [this.grow(Shape.cone(this.x, this.y, a, M0.bite.span, M0.bite.r))]; break;
      case 'lunge': { this.aim = a; const wall = Math.max(160, pitRay(this.x, this.y, a, this.r * 0.5)); this.shapes = [this.grow(Shape.lane(this.x, this.y, a, Math.min(M0.lunge.len, wall), M0.lunge.w), wall)]; break; }
      case 'net': { this.aim = a; const k = Math.min(d, M0.net.far); const p = { x: this.x + c(a) * k, y: this.y + s(a) * k, r: 10 }; pitClamp(p); this.shapes = [this.grow(Shape.circle(p.x, p.y, M0.net.r))]; break; }
      case 'barbs': this.shapes = [this.grow(Shape.cone(this.x, this.y, this.ang + Math.PI, M0.barbs.span, M0.barbs.r))]; break;
      case 'cage': this.aim = a; this.shapes = this.ring(); break;
      case 'cradle': { const e = this.cr; this.aim = e ? angTo(this, e) : a; this.shapes = e ? [Shape.circle(e.x, e.y, M0.cradle.r)] : []; break; }
      case 'rope': { if (this.ph === 0) { this.base = this.aim = a; this.shapes = [this.ropeLine()]; } break; }
      case 'loom': { if (this.ph === 0) { this.base = this.aim = a; this.shapes = this.loomLines(); } break; }
      default: this.shapes = [];
    }
  }
  // Tightrope: the line, from her to the wall through whoever she is after; and the marks along it
  ropeLine(w = MATRON.moves.rope.w) { const a = this.base, x = this.ropeAt ? this.ropeAt.x : this.x, y = this.ropeAt ? this.ropeAt.y : this.y, x0 = x + Math.cos(a) * 60, y0 = y + Math.sin(a) * 60; return Shape.lane(x0, y0, a, Math.max(120, pitRay(x0, y0, a, 0)), w); }
  ropeMark(n) { const R = MATRON.moves.rope, L = this.ropeL, d = Math.min((n + 1) * R.apart, L.len - 50); return Shape.circle(L.x + Math.cos(L.ang) * d, L.y + Math.sin(L.ang) * d, R.r); }
  // The Loom: four threads side by side, the way she faces; and the dart across them
  loomLines() {
    const L = MATRON.moves.loom, a = this.base, out = [];
    // (one of the four runs straight through whoever she is after: standing still is not the way out)
    for (const k of [-1.5, -0.5, 0.5, 1.5].map(v => v + this.loomS)) {
      const x = this.x - Math.sin(a) * k * L.apart, y = this.y + Math.cos(a) * k * L.apart;
      if (Math.hypot(x - PIT.cx, y - PIT.cy) < PIT.R - 30) out.push(Shape.lane(x, y, a, Math.max(100, pitRay(x, y, a, 0)), L.w));
    }
    return out;
  }
  loomDart() {
    const L = MATRON.moves.loom, a = this.base, d = clamp(this.loomD, 200, 430), c = { x: this.loomAt.x + Math.cos(a) * d, y: this.loomAt.y + Math.sin(a) * d, r: 10 };
    pitClamp(c, 40);
    const pa = a + Math.PI / 2, back = pitRay(c.x, c.y, pa + Math.PI, 70), x0 = c.x - Math.cos(pa) * back, y0 = c.y - Math.sin(pa) * back;
    return Shape.lane(x0, y0, pa, back + pitRay(c.x, c.y, pa, 70), L.dart[1]);
  }
  // A blow grown by her reach. wall: how far a lane can go before it meets the wall
  grow(s, wall) { const q = bigger(s, MATRON.reach)[0]; if (wall !== undefined && q.k === 'lane') q.len = Math.min(q.len, wall); return q; }
  strand(a) { const x = this.x + Math.cos(a) * 60, y = this.y + Math.sin(a) * 60, w = pitRay(x, y, a, 0); return this.grow(Shape.lane(x, y, a, w, MATRON.moves.spit.w), w); }
  // Each leg comes down a little to its own side; the last time, both do.
  spot(n) {
    const S = MATRON.moves.stabs, q = this.target(), a = angTo(this, q), big = n === this.N - 1 && this.legs() === 2, sd = big ? 0 : this.side * (n % 2 && this.legs() === 2 ? -1 : 1) * 20;
    const d = clamp(dist(this, q), S.reach[0], S.reach[1]);
    return this.grow(Shape.circle(this.x + Math.cos(a) * d - Math.sin(a) * sd, this.y + Math.sin(a) * d + Math.cos(a) * sd, big ? S.rBig : S.r));
  }
  // Where each of her eight needles comes down in the cage: round her, at each leg's own angle (from the
  // way she faces). gaps: the front legs she no longer has
  needles() { const R = this.rig, S = MATRON.moves.cage, d = S.r0 + S.at; return R.angs.map((q, i) => ({ i, a: this.ang + q, x: this.x + Math.cos(this.ang + q) * d, y: this.y + Math.sin(this.ang + q) * d })); }
  ring() {
    const S = MATRON.moves.cage, r = S.r * MATRON.reach, gaps = this.needles().filter(n => (n.i === 0 && this.parts.legR.broken) || (n.i === 4 && this.parts.legL.broken)).map(n => n.a).sort((p, q) => p - q);
    if (!gaps.length) return [Shape.band(this.x, this.y, 0, TAU, S.r0, r)];
    // a band from each gap round to the next
    // (the two front legs are close together, so with both gone there is one wide gap between them)
    return gaps.map((g, i) => { const to = i + 1 < gaps.length ? gaps[i + 1] : gaps[0] + TAU, span = to - g - S.gap; return span > 0.4 && Shape.band(this.x, this.y, g + S.gap / 2 + span / 2, span, S.r0, r); }).filter(Boolean);
  }

  hitAll(shapes, dmg, opts = {}) {
    let got = null;
    for (const t of hostilesOf('foe')) if (!t.dead && shapes.some(s => Shape.hits(s, t)) && t.takeHit(dmg * this.dmgMult, this, { ang: angTo(this, t), ...opts }) === 'hit' && (!got || t === G.player)) got = t;
    return got;
  }

  // At a seam between sets: health gates turn the act; otherwise the next set.
  seam() {
    const A = MATRON.acts[this.act - 1], k = this.hp / this.maxHp;
    if (this.act === 1 && k <= A.gate) { this.go('weaveGo'); return; }
    if (this.act === 2 && k <= A.gate) { this.go('turn3'); return; }
    if (this.behindT > 2) { this.behindT = 0; this.queue = ['barbs']; return; }
    this.nextSet();
  }
  // Greed: someone still hitting her as the last move of a set ends can get one more, straight away (greedy() in
  // framework.js): her legs, the cage of them, or (in the last act) her bite.
  greed() {
    const turning = !!this.toAct || (this.act < 3 && this.hp / this.maxHp <= MATRON.acts[this.act - 1].gate);
    if (greedy(this, this.red ? MatRed.greed(this) : this.act === 3 ? ['bite', 'stabs', 'cage'] : ['stabs', 'cage'], turning, '#c8f0a0')) Sfx.play('matHiss');
  }
  endMove() {
    this.z = 0; this.hidden = false; this.shapes = []; this.next = null; this.thread = null; this.planted = {}; this.husk = false; this.ropeAt = null; this.egged = false;
    if (this.toAct) { this.act = this.toAct; this.toAct = 0; this.setIdx = 0; this.enrage = Math.floor(this.enrage / 2); this.queue = []; }
    this.gapT = this.queue.length ? MATRON.then : rand(...MATRON.gap[this.act - 1]);
    this.go('idle');
  }
  // (another move to come in this set: she goes into it sooner, a combo)
  rest(sec) { if (this.red && MatRed.chain(this)) return; this.shapes = []; this.next = null; this.recoverT = this.queue.length ? Math.max(0.3, sec * MATRON.link) : sec; this.go('recover'); }

  // ------------------------------------------------------------ update

  update(dt) {
    this.flash -= dt; this.hurtT -= dt;
    if (this.state === 'corpse') { this.animate(dt); return; }
    if (this.stutter > 0) { this.stutter -= dt; this.animate(dt); return; }
    this.t += dt;
    if (!this.down) this.stagger = Math.max(0, this.stagger - 2.5 * dt);
    const M0 = MATRON.moves, P = G.player;
    let face = null, rate = 6;
    this.heat = chase(this.heat, this.dark ? 0 : ['idle', 'recover', 'down', 'splay', 'intro'].includes(this.state) ? this.act : Math.min(5, this.act + 2), 5, dt);

    const RS = this.red && MatRed.step(this, dt);   // (Red: a move of her own)
    if (RS) { face = RS.face; rate = RS.rate || rate; } else switch (this.state) {
      case 'intro': this.updateIntro(dt); face = Math.PI / 2; break;

      case 'idle': {
        // sidles in with her front legs up, never quite straight at you
        this.lookAgain();
        const q = this.target(), d = dist(this, q), a = angTo(this, q), far = d > 235 ? 1 : d < 150 ? -0.6 : 0;
        face = a; rate = 4.2;
        const sway = Math.sin(this.rig.time * 0.9) * 0.6, v = MATRON.speed * (this.act === 3 ? 1.2 : 1), burst = Math.sin(this.rig.time * 3.1) > -0.45 ? 1.15 : 0.1;
        this.x += (Math.cos(a) * far - Math.sin(a) * sway) * v * burst * dt; this.y += (Math.sin(a) * far + Math.cos(a) * sway) * v * burst * dt;
        this.behindT = Math.abs(angDiff(this.ang, angTo(this, P))) > 1.9 && dist(this, P) < 280 ? this.behindT + dt * 2 : Math.max(0, this.behindT - dt * 0.5);
        this.gapT -= dt;
        if (this.gapT <= 0) {
          if (!this.queue.length) { this.seam(); if (this.state !== 'idle') break; }
          this.startMove(this.queue.shift());
        }
        break;
      }

      case 'stabs': {
        const S = M0.stabs, q = this.target();
        if (!this.locked) {
          this.lookAgain();
          if (this.t < this.T - S.plant && dist(this, q) > S.reach[1] - 30) { const a = angTo(this, q); this.x += Math.cos(a) * S.step * dt; this.y += Math.sin(a) * S.step * dt; }
          this.aimNow();
          if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); this.glint(); }
        }
        face = this.aim; rate = 9;
        if (this.t < this.T) break;
        const big = this.n === this.N - 1 && this.legs() === 2, c = this.shapes[0];
        this.hitAll(this.shapes, big ? S.dmgBig : S.dmg);
        this.stabFx(c, big);
        const right = this.side * (this.n % 2 && this.legs() === 2 ? -1 : 1) > 0;
        this.planted = big ? { 0: [c.x, c.y], 4: [c.x, c.y] } : { [right ? 0 : 4]: [c.x, c.y] };
        if (++this.n >= this.N) { this.rest(S.rec); break; }
        this.locked = false; this.T = this.n === this.N - 1 && this.legs() === 2 ? S.last : S.next;
        this.t = 0; this.did = {};
        this.aimNow();
        break;
      }

      case 'spit': {
        const S = M0.spit;
        if (!this.locked) { if (this.N === 1) this.lookAgain(); if (this.n === 0 && this.N > 1) this.base = angTo(this, this.target()); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); } }
        face = this.aim; rate = 8;
        if (this.t < this.T) break;
        const s = this.shapes[0];
        this.hitAll(this.shapes, S.dmg, { down: false });
        Web.line(s.x, s.y, s.ang, s.len - 30);
        this.silkShot(s.ang, s.len);
        if (++this.n >= this.N) { this.rest(S.rec); break; }
        this.locked = false; this.T = S.next; this.t = 0; this.did = {};
        this.aimNow();
        break;
      }

      case 'pull': {
        const S = M0.pull;
        if (!this.locked) { this.lookAgain(); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); this.glint(); } }
        face = this.aim; rate = 9;
        if (this.t < this.T) break;
        const s = this.shapes[0];
        let got = this.hitAll(this.shapes, S.dmg, { down: false });
        if (got !== P && this.red && MatRed.taut(this, S.dmg)) got = P;   // (Red: along her own silk)
        Sfx.play('matThread'); this.silkShot(s.ang, got === P ? dist(this, P) : s.len);
        if (got === P && !P.dead) { this.shapes = []; this.thread = { hp: S.hp, k: 0 }; this.go('reel'); } else { Web.patch(s.x + Math.cos(s.ang) * (s.len - 70), s.y + Math.sin(s.ang) * (s.len - 70), 100); this.rest(S.rec * 0.8); }
        break;
      }
      case 'reel': {
        // hand over hand. On stone he can outrun it, and on silk he can't
        const S = M0.pull, d = dist(this, P), a = angTo(P, this), v = Web.under(P.x, P.y) ? S.fast : S.slow, Q = this.thread;
        face = angTo(this, P); rate = 8;
        this.aim = face;
        if (!Q || P.dead) { this.rest(0.5); break; }
        Q.k = Math.min(1, Q.k + dt * 6);
        if (P.state !== 'dash' && P.z < 20) { P.x += Math.cos(a) * v * dt; P.y += Math.sin(a) * v * dt; }
        if (Math.floor(this.t / 0.42) !== Math.floor((this.t - dt) / 0.42)) Sfx.play('matReel');
        if (d > S.far && this.t > 0.4) this.cutThread(9);
        else if (d < S.near) { G.run.reeled = (G.run.reeled || 0) + 1; this.thread = null; this.begin('bite'); } else if (this.t > S.most) {
          // she has had enough of this, and hauls with everything she has
          P.kx = Math.cos(a) * 1500; P.ky = Math.sin(a) * 1500;
          Sfx.play('matThread'); Cam.shake(8, 0.25);
          G.run.reeled = (G.run.reeled || 0) + 1;
          this.thread = null; this.begin('bite');
        }
        break;
      }

      case 'bite': {
        const S = M0.bite;
        if (!this.locked) { this.lookAgain(); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); } }
        face = this.aim; rate = 10;
        if (this.t < this.T) break;
        this.hitAll(this.shapes, S.dmg, { shove: 500 });
        const p = { x: this.x + Math.cos(this.aim) * 150, y: this.y + Math.sin(this.aim) * 150 };
        FX.bite(p.x, p.y, 46, 60, MAT_COLS.edge); FX.bitBurst(p.x, p.y, 30, 16, { ang: this.aim, speed: 300, up: 180, cols: MAT_COLS.gore });
        Sfx.play('matBite'); Cam.shake(9, 0.25);
        this.rest(S.rec);
        break;
      }

      case 'lunge': {
        const S = M0.lunge;
        if (!this.locked) { this.lookAgain(); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; this.glint(true); } }
        face = this.aim; rate = 11;
        if (Math.random() < dt * 34) FX.bit(this.x + rand(-60, 60), this.y + rand(-40, 40), { z: rand(10, 90), vz: 130, cols: ['#ffffff', '#6ab8ff', '#1c4fa0'] });
        if (this.t < this.T) break;
        this.from = { x: this.x, y: this.y }; this.run = this.shapes[0]; this.hits = new Set();
        this.go('dart'); Sfx.play('matDart'); FX.dust(this.x, this.y, 16, this.aim + Math.PI, { speed: 340, size: 10 });
        break;
      }
      case 'dart': {
        const S = M0.lunge, k = clamp(this.t / S.dur, 0, 1), L = this.run, was = this.was || 0, at = (L.len - this.r * 0.6) * easeOut(k);
        this.x = this.from.x + Math.cos(L.ang) * at; this.y = this.from.y + Math.sin(L.ang) * at;
        face = L.ang; rate = 20;
        const seg = Shape.lane(this.from.x, this.from.y, L.ang, Math.min(L.len, at + this.r * 0.6), L.w);
        for (const t of hostilesOf('foe')) {
          if (t.dead || this.hits.has(t) || !Shape.hits(seg, t)) continue;
          const r = t.takeHit(S.dmg * this.dmgMult, this, { ang: L.ang, counterable: true, shove: 160, down: false });
          if (r) this.hits.add(t);
          if (r === 'hit' && t === P && !P.dead) { P.snagged(4); this.caught = !!P.wrap; }
        }
        this.was = at;
        if (Math.random() < dt * 60) FX.dust(this.x, this.y, 1, L.ang + Math.PI, { speed: 200, size: 8 });
        if (k < 1 || this.state !== 'dart') break;
        this.was = 0;
        FX.dust(this.x, this.y, 12, L.ang, { speed: 260, size: 9 });
        if (this.caught) { this.caught = false; this.begin('bite'); this.T = 1.15; } else this.rest(S.rec);
        break;
      }

      case 'climb': {
        const k = clamp(this.t / this.climbT, 0, 1), up = clamp((k - 0.35) / 0.65, 0, 1);
        if (up > 0 && this.once('off')) { FX.dust(this.x, this.y, 18, null, { speed: 300, size: 11 }); FX.ring(this.x, this.y, 20, 160, MAT_COLS.edge, 0.4, 8); Sfx.play('matLeap'); this.rig.squash(1.12); this.thread = null; }
        this.z = 980 * up * up;
        this.hidden = this.z > 640;
        if (k < 1) break;
        this.hidden = true; this.locked = false;
        this.T = M0.drop.track + M0.drop.lock;
        this.go('above');
        if (this.red) MatRed.eggs(this);
        break;
      }
      case 'above': {
        // all there is of her is the shadow
        const S = M0.drop, q = this.target();
        this.lookAgain();
        if (this.t < S.track) {
          const d = dist(this, q), v = Math.min(S.speed * Math.min(1, 0.3 + this.t * 1.6), d * 9), a = angTo(this, q);
          if (d > 2) { this.x += Math.cos(a) * v * dt; this.y += Math.sin(a) * v * dt; }
          pitClamp(this, 4);
        } else if (!this.locked) { this.locked = true; Sfx.play('matGlint'); }
        this.shapes = [this.grow(Shape.circle(this.x, this.y, S.r))];
        const left = this.T - this.t;
        if (left < S.fall) { this.hidden = false; this.z = 980 * Math.pow(Math.max(0, left) / S.fall, 1.2); if (this.once('fall')) Sfx.play('matFall'); }
        if (left > 0) break;
        this.z = 0; this.hidden = false;
        this.landed(S);
        break;
      }
      case 'spring':
        // the web takes her weight, and throws it back
        if (this.t < MATRON.moves.drop.spring) break;
        this.climbT = M0.drop.again;
        this.go('climb');
        break;
      case 'splay':
        if (this.t > this.downT) { if (this.once('up')) Sfx.play('matHiss'); this.endMove(); }
        break;

      case 'pluck': {
        face = angTo(this, this.target()); rate = 2;
        if (Math.random() < dt * 26) { const w = Web.w.knots; if (w.length) { const k = pick(w); FX.bit(k.x, k.y, { z: 3, vz: rand(40, 120), cols: MAT_COLS.gore }); } }
        if (this.t > this.T * 0.45) Web.w.shiver = 0.3;
        if (this.t < this.T) break;
        this.cutAll(this.cut);
        this.rest(M0.pluck.rec);
        break;
      }

      case 'net': {
        const S = M0.net;
        if (!this.locked) { this.lookAgain(); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matNet'); G.projectiles.push(new SilkNet(this, this.shapes[0], S.lock)); } }
        face = this.aim; rate = 8;
        if (this.t < this.T) break;
        const c = this.shapes[0], got = this.hitAll(this.shapes, S.dmg, { shove: 60, down: false });
        Web.patch(c.x, c.y, S.patch);
        FX.bitBurst(c.x, c.y, 10, 24, { speed: 300, up: 160, cols: SILK_BITS }); FX.ring(c.x, c.y, 30, c.r, '#e6dcf0', 0.35, 8);
        Sfx.play('matWeb', 2);
        if (got === P && !P.dead) P.snagged(4);
        this.rest(S.rec);
        break;
      }

      case 'barbs': {
        const S = M0.barbs;
        if (this.t < this.T) { if (Math.random() < dt * 40 && this.rig.J) { const A = this.rig.J.abd; FX.bit(A.x, A.y, { z: A.u + 20, vx: rand(-80, 80), vy: rand(-80, 80), vz: rand(40, 140), grav: 160, life: 0.5, cols: SILK_BITS }); } break; }
        this.hitAll(this.shapes, S.dmg);
        const s = this.shapes[0];
        for (let i = 0; i < 18; i++) { const a = s.ang + (i / 17 - 0.5) * S.span; FX.cut(this.x + Math.cos(a) * rand(130, 260), this.y + Math.sin(a) * rand(130, 260), rand(10, 60), Math.atan2(Math.sin(a) * TILT, Math.cos(a)), rand(60, 120), 2, { c: '#f4ecff', dark: '#2a1422', life: 0.22 }); }
        Sfx.play('matBarbs'); Cam.shake(6, 0.2);
        this.rest(S.rec);
        break;
      }

      case 'cage': {
        // she turns to face him while she gathers, then holds still: the gaps a broken leg leaves stay put
        const S = M0.cage;
        if (!this.locked) { this.lookAgain(); this.aimNow(); face = this.aim; rate = 7; if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); this.glint(); this.aimNow(); } }
        if (this.t > S.coil && Math.random() < dt * 30 && this.rig.J) { const q = rand(TAU); FX.dust(this.x + Math.cos(q) * 70, this.y + Math.sin(q) * 70, 1, q, { speed: 60, size: 6, life: 0.3 }); }
        if (this.t < this.T) break;
        if (this.once('slam')) { this.hitAll(this.shapes, S.dmg, { shove: 520, down: true }); this.cageFx(); this.shapes = []; }
        if (this.t >= this.T + S.slam) this.rest(S.rec - S.slam);
        break;
      }

      case 'venom': {
        // rearing, then a gob from her fangs at each beat; each falls where he is as she throws it
        const S = M0.venom;
        if (this.n < this.N) { this.lookAgain(); face = angTo(this, this.target()); rate = 6; this.aim = face; }
        if (this.n < this.N && this.rig.J && Math.random() < dt * 26) { const h = this.head; FX.bit(h.x + rand(-8, 8), h.y + rand(-8, 8), { z: this.rig.J.O.u + 6, vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(-40, 20), grav: 420, life: 0.5, cols: MAT_COLS.gore }); }
        if (this.n < this.N && this.t >= this.T + this.n * S.every) {
          const q = this.target(), p = { x: q.x, y: q.y, r: 10 };
          pitClamp(p, 20);
          G.projectiles.push(new VenomGlob(this, this.grow(Shape.circle(p.x, p.y, S.r)), S.fly, !this.parts.spin.broken && this.act < 3 ? S.patch : 0));
          Sfx.play('matSpit'); this.rig.squash(0.96);
          this.n++;
        }
        if (this.n >= this.N && this.t >= this.T + (this.N - 1) * S.every + 0.12) this.rest(S.rec);
        break;
      }

      case 'brood': {
        const S = M0.brood, sac = this.sac;
        face = angTo(this, sac); rate = 5;
        if (sac.state !== 'stir') { this.rest(0.7); break; }
        if (this.t < S.tell) break;
        for (let i = 0; i < S.n[this.act - 1]; i++) {
          const p = pitPoint(sac.ang + (i - (S.n[this.act - 1] - 1) / 2) * 0.06, 70 + (i % 2) * 40), w = spawnWolf('spiderling', p.x, p.y, 'foe');
          w.z = 90;
        }
        sac.burst();
        this.rest(0.4);
        break;
      }

      case 'cradle': {
        // she gathers silk, watching one of his shadows; the mark follows it until her aim locks
        const S = M0.cradle, e = this.cr;
        if (!e || e.dead) { this.rest(0.4); break; }
        if (!this.locked) { this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); } }
        face = this.aim; rate = 8;
        if (this.t < this.T) break;
        const c = this.shapes[0];
        this.silkShot(angTo(this, c), dist(this, c));
        FX.ring(c.x, c.y, 30, c.r, '#e6dcf0', 0.35, 8); FX.bitBurst(c.x, c.y, 10, 20, { speed: 260, up: 200, cols: SILK_BITS }); Sfx.play('matNet');
        if (Shape.hits(c, e)) { G.projectiles.push(new Cradle(e, S.hold, S.cut)); FX.text(e.x, e.y, 'CUT IT DOWN', '#ffe4ee', 14, 110); }
        this.rest(S.rec);
        break;
      }

      case 'rope': {
        const S = M0.rope;
        if (this.ph === 0) {
          // one line, through him to the wall
          if (!this.locked) { this.lookAgain(); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); } }
          face = this.aim; rate = 8;
          if (this.t < this.T) break;
          const L = this.ropeL = this.shapes[0];
          this.hitAll([L], S.dmg);
          Web.line(L.x, L.y, L.ang, L.len - 30); this.silkShot(L.ang, L.len);
          this.ropeN = Math.max(1, Math.min(S.n, Math.floor((L.len - 50) / S.apart)));
          this.ph = 1; this.n = 0; this.t = 0; this.T = S.every + 0.12; this.did = {};
          this.shapes = [this.ropeMark(0)]; this.next = this.ropeN > 1 ? this.ropeMark(1) : null;
          break;
        }
        if (this.ph === 1) {
          // she runs it: to each mark in turn, and a needle down into it
          const c = this.shapes[0], L = this.ropeL, stand = { x: c.x - Math.cos(L.ang) * 96, y: c.y - Math.sin(L.ang) * 96 }, k = 1 - Math.exp(-14 * dt);
          this.x += (stand.x - this.x) * k; this.y += (stand.y - this.y) * k;
          face = L.ang; rate = 12;
          if (this.t < this.T) break;
          this.hitAll([c], S.stab); this.stabFx(c, false);
          if (++this.n >= this.ropeN) { this.ph = 2; this.t = 0; this.T = S.pluck[0]; this.did = {}; this.next = null; this.ropeAt = { x: L.x - Math.cos(L.ang) * 60, y: L.y - Math.sin(L.ang) * 60 }; this.shapes = [Shape.lane(L.x, L.y, L.ang, L.len, S.pluck[1])]; Web.strum(this.x, this.y, this.T); Sfx.play('matStrum'); break; }
          this.t = 0; this.T = S.every; this.did = {};
          this.shapes = [this.ropeMark(this.n)]; this.next = this.n + 1 < this.ropeN ? this.ropeMark(this.n + 1) : null;
          break;
        }
        // and plucks it: the whole line snaps
        face = this.ropeL.ang + Math.PI; rate = 10;
        if (this.t < this.T) break;
        const L = this.ropeL;
        this.hitAll(this.shapes, S.pluck[2], { shove: 240 });
        for (let i = 0; i < 9; i++) { const d = L.len * (i + 0.5) / 9, x = L.x + Math.cos(L.ang) * d, y = L.y + Math.sin(L.ang) * d; FX.cut(x, y, 30, Math.atan2(Math.sin(L.ang) * TILT, Math.cos(L.ang)), 130, 3, { c: '#f4ecff', dark: '#2a1422', life: 0.24 }); FX.bitBurst(x, y, 20, 4, { speed: 220, up: 220, cols: SILK_BITS }); }
        Sfx.play('matWeb', 2); Sfx.play('matBarbs'); Cam.shake(8, 0.25);
        this.ropeAt = null;
        this.rest(S.rec);
        break;
      }

      case 'loom': {
        const S = M0.loom;
        if (this.ph === 0) {
          // four threads, side by side
          if (!this.locked) { this.lookAgain(); this.aimNow(); if (this.t >= this.T - S.lock) { this.locked = true; Sfx.play('matGlint'); } }
          face = this.aim; rate = 8;
          if (this.t < this.T) break;
          this.hitAll(this.shapes, S.dmg);
          for (const L of this.shapes) { Web.line(L.x, L.y, L.ang, L.len - 30); FX.cut(L.x + Math.cos(L.ang) * L.len / 2, L.y + Math.sin(L.ang) * L.len / 2, 20, Math.atan2(Math.sin(L.ang) * TILT, Math.cos(L.ang)), L.len, 3, { c: '#f4ecff', dark: '#2a1422', life: 0.3 }); }
          Sfx.play('matSpit'); Sfx.play('matWeb', 1); Cam.shake(5, 0.2);
          this.threads = this.shapes; this.loomAt = { x: this.x, y: this.y }; this.loomD = dist(this, this.target());
          this.ph = 1; this.t = 0; this.T = S.dart[0]; this.did = {};
          this.shapes = [this.loomDart()]; this.from = { x: this.x, y: this.y };
          break;
        }
        const D = this.shapes[0];
        if (this.ph === 1) {
          // she scuttles to the end of the row, and turns along it
          const k = smooth(clamp(this.t / (this.T - 0.15), 0, 1)), sx = D.x + Math.cos(D.ang) * 30, sy = D.y + Math.sin(D.ang) * 30;
          this.x = lerp(this.from.x, sx, k); this.y = lerp(this.from.y, sy, k);
          face = k < 0.7 ? angTo(this.from, D) : D.ang; rate = 10;
          if (this.t < this.T) break;
          this.hitAll([D], S.dart[2], { shove: 480 });
          // where her path crosses each thread, it bursts
          for (const L of this.threads) { const den = Math.sin(D.ang - L.ang); if (Math.abs(den) < 0.05) continue; const u = ((L.x - D.x) * Math.sin(L.ang) - (L.y - D.y) * Math.cos(L.ang)) / -den, x = D.x + Math.cos(D.ang) * u, y = D.y + Math.sin(D.ang) * u; if (u > 0 && u < D.len) { FX.ring(x, y, 14, 80, '#ffe4ee', 0.3, 7); FX.bitBurst(x, y, 20, 12, { speed: 280, up: 240, cols: SILK_BITS }); } }
          FX.slash({ x: D.x, y: D.y, ang: D.ang, z: 40, thrust: true, w: 30, len: D.len, sweep: S.run, life: 0.24, cols: ['#2a1422', '#ff5c96', '#ffd4e4', '#ffffff'] });
          Sfx.play('matDart'); Cam.shake(9, 0.25);
          this.ph = 2; this.t = 0; this.from = { x: this.x, y: this.y };
          break;
        }
        // across
        const k = clamp(this.t / S.run, 0, 1), ex = D.x + Math.cos(D.ang) * (D.len - 40), ey = D.y + Math.sin(D.ang) * (D.len - 40);
        this.x = lerp(this.from.x, ex, k); this.y = lerp(this.from.y, ey, k); face = D.ang; rate = 20;
        if (k >= 1) { pitClamp(this, 6); this.rest(S.rec); }
        break;
      }

      case 'dress': {
        // the skin stands where she was; she is the shadow over him, and then she is on him
        const S = M0.dress, q = this.target(), left = this.T - this.t;
        this.lookAgain();
        if (left > S.lock) { const d = dist(this.dp, q), v = Math.min(S.speed * Math.min(1, 0.3 + this.t * 1.6), d * 9), a = angTo(this.dp, q); if (d > 2) { this.dp.x += Math.cos(a) * v * dt; this.dp.y += Math.sin(a) * v * dt; } pitClamp(this.dp, 4); }
        else if (!this.locked) { this.locked = true; Sfx.play('matGlint'); }
        this.shapes = [this.grow(Shape.circle(this.dp.x, this.dp.y, S.r))];
        if (left < S.fall && this.husk) {
          // the skin comes apart, and she falls out of the dark
          this.husk = false;
          FX.bitBurst(this.x, this.y, 60, 40, { speed: 300, up: 320, life: 0.9, cols: SILK_BITS }); FX.ring(this.x, this.y, 20, 140, '#e6dcf0', 0.4, 8); FX.dust(this.x, this.y, 12, null, { speed: 200, size: 11 });
          Sfx.play('matWeb', 2); Sfx.play('matFall');
          this.x = this.dp.x; this.y = this.dp.y;
        }
        if (!this.husk) this.z = 980 * Math.pow(Math.max(0, left) / S.fall, 1.2);
        if (left > 0) break;
        this.z = 0;
        this.landed(M0.drop);
        break;
      }

      case 'recover': if (this.t > this.recoverT) { this.greed(); this.endMove(); } break;
      case 'jar': jarBack(this, dt); if (this.t > PARTS.jar) jarDone(this); break;

      case 'weaveGo': case 'weave': this.updateWeave(dt); face = angTo(this, P); rate = 2; break;
      case 'turn3': this.updateTurn(dt); face = angTo(this, P); rate = 3; break;

      case 'down':
        if (this.t > this.downT) {
          this.stagger = 0;
          this.endMove();
        }
        break;
      case 'dying': this.updateDying(dt); break;
    }

    if (this.act > 1) strayStep(this, dt, MATRON.drip.with.includes(this.state), MATRON.drip.every[this.act - 1], (x, y) => this.drip(x, y));
    if (face !== null) this.ang = turnToward(this.ang, face, rate * dt);
    if (this.state !== 'intro') pitClamp(this, 2);
    this.animate(dt);
  }

  stabFx(c, big) {
    Sfx.play('matStab', big ? 1 : 0); Cam.shake(big ? 13 : 5, big ? 0.35 : 0.18);
    for (const s of big ? [-1, 1] : [0]) {
      const x = c.x - Math.sin(this.aim) * s * 30, y = c.y + Math.cos(this.aim) * s * 30;
      FX.crack(x, y, big ? 80 : 56, 1.2); FX.dust(x, y, 8, null, { speed: 220, size: 9 });
      FX.bitBurst(x, y, 4, 12, { speed: 260, up: 320, life: 0.7, cols: ['#e0d0dc', '#7e6a84', '#3a2c44'] });
      FX.cut(x, y, 60, -Math.PI / 2, 130, 3.4, { c: MAT_COLS.pale, dark: MAT_COLS.dark, life: 0.16 });
    }
    if (big) { FX.ring(c.x, c.y, 20, c.r * 1.1, MAT_COLS.edge, 0.4, 10); this.rig.squash(0.9); }
  }
  // Every needle she still has goes into the floor round her, and stays there a moment.
  cageFx() {
    const S = MATRON.moves.cage, r = S.r * MATRON.reach;
    Sfx.play('matStab', 1); Sfx.play('matLand', 1); Cam.shake(15, 0.4); this.rig.squash(0.82);
    this.planted = {};
    for (const n of this.needles()) {
      if ((n.i === 0 && this.parts.legR.broken) || (n.i === 4 && this.parts.legL.broken)) continue;
      this.planted[n.i] = [n.x, n.y];
      FX.crack(n.x, n.y, 70, 1.2); FX.dust(n.x, n.y, 6, n.a, { speed: 240, size: 9 });
      FX.bitBurst(n.x, n.y, 4, 8, { ang: n.a, speed: 260, up: 300, life: 0.7, cols: ['#e0d0dc', '#7e6a84', '#3a2c44'] });
      FX.cut(n.x, n.y, 50, -Math.PI / 2, 110, 3, { c: MAT_COLS.pale, dark: MAT_COLS.dark, life: 0.16 });
    }
    // the shock runs out through the ring, never in toward her
    // (not through a gap a broken leg leaves)
    if (this.shapes.length === 1 && this.shapes[0].span >= TAU - 0.01) FX.ring(this.x, this.y, S.r0, r, MAT_COLS.edge, 0.32, 10);
    FX.dust(this.x, this.y, 10, null, { speed: 160, size: 10 });
  }
  silkShot(a, len) {
    const J = this.rig.J, o = J ? J.abd : this;
    FX.cut(this.x + Math.cos(a) * len * 0.5, this.y + Math.sin(a) * len * 0.5, 22, Math.atan2(Math.sin(a) * TILT, Math.cos(a)), len, 3, { c: '#ffffff', dark: '#3a2c48', life: 0.22 });
    FX.bitBurst(o.x, o.y, (o.u || 60) + 10, 12, { ang: a, spread: 0.5, speed: 420, up: 80, cols: SILK_BITS });
    Sfx.play('matSpit'); Cam.shake(4, 0.15);
  }
  glint(blue) {
    const J = this.rig.J;
    if (!J) return;
    const o = blue ? { c: '#6ab8ff', dark: '#0a1030', life: 0.26 } : { c: '#ff9ac0', dark: MAT_COLS.dark, life: 0.24 }, h = this.head;
    FX.cut(h.x, h.y, J.O.u + 12, 0, 110, 3, o); FX.cut(h.x, h.y, J.O.u + 12, Math.PI / 2, 50, 2.4, o);
  }

  // Down she comes. Silk throws her straight back up; stone doesn't.
  landed(S) {
    this.hitAll([this.grow(Shape.circle(this.x, this.y, S.r))], S.dmg, { shove: 520, down: true });
    const silk = Web.cover(this.x, this.y, 80) >= S.silk;
    this.drops--; this.shapes = [];
    this.rig.squash(0.6); Sfx.play('matLand', silk ? 0 : 1); Cam.shake(silk ? 12 : 20, 0.4);
    FX.ring(this.x, this.y, 30, S.r * MATRON.reach * 1.15, silk ? '#e6dcf0' : MAT_COLS.edge, 0.45, 12);
    FX.dust(this.x, this.y, 22, null, { speed: 340, size: 12, up: 130 });
    if (!silk) {
      FX.crack(this.x, this.y, 150, 1.4);
      G.run.stone = (G.run.stone || 0) + 1;
      Sfx.play('matSplay'); feel(3, this);
      this.queue = []; this.downT = S.splay; this.go('splay');
    } else if (this.drops > 0) { Web.w.shiver = 0.5; this.go('spring'); Sfx.play('matSpring'); } else this.rest(S.rec);
  }

  // A drop of venom from the web overhead: its mark, then it comes down on its thread.
  drip(x, y) {
    const D = MATRON.drip, me = this;
    return new Stray(this, x, y, {
      r: D.r * MATRON.reach, wait: D.wait, stay: 0.1,
      mark: (g, q) => Shape.draw(g, Shape.circle(q.x, q.y, q.r), q.t / q.wait),
      land: q => {
        q.strike(D.dmg * me.dmgMult, 90);
        FX.ring(q.x, q.y, 8, q.r, MAT_COLS.edge, 0.28, 6); FX.bitBurst(q.x, q.y, 4, 12, { speed: 220, up: 160, life: 0.5, cols: MAT_COLS.gore });
        Sfx.play('matAcid');
        if (me.act < 3) Web.patch(q.x, q.y, D.patch);
      },
      // a bead on a thread, let down out of the dark in its last moment
      paint: (g, q) => {
        if (q.done) return;
        const k = clamp((q.t - q.wait + 0.42) / 0.42, 0, 1);
        if (k <= 0) return;
        const L = PixLayer.begin(g), X = Math.round(scrX(q.x, q.y) * ART_S), Y = Math.round(scrY(q.x, q.y, 520 * (1 - k * k)) * ART_S);
        L.row(X, Y - 400, 1, packRGB(255, 246, 252, 200)); for (let y = Y - 400; y < Y - 4; y += 1) L.dot(X, y, packRGB(220, 206, 230, 150));
        L.oval(X, Y, 3.4, 3.8, packRGB(48, 6, 28)); L.oval(X, Y, 2.4, 2.8, packRGB(200, 40, 100)); L.dot(X - 1, Y - 1, packRGB(255, 212, 228));
        L.end();
      },
    });
  }

  // Every web at once.
  cutAll(dmg) {
    const w = Web.w;
    for (const t of hostilesOf('foe')) if (!t.dead && (t.z || 0) < 30 && Web.touches(t)) t.takeHit(dmg * this.dmgMult, this, { ang: angTo(this, t), shove: 260, down: false });
    w.pluck = null; w.shiver = 0.6;
    w.knots.forEach((k, i) => { if (i % 2 === 0) FX.cut(k.x, k.y, 10, rand(TAU), rand(60, 120), 2, { c: i % 4 ? '#ff9ac0' : '#ffffff', dark: MAT_COLS.dark, life: 0.22 }); });
    if (w.rim < PIT.R) for (let i = 0; i < 26; i++) { const q = i / 26 * TAU, d = lerp(w.rim, PIT.R, Math.random()); FX.cut(PIT.cx + Math.cos(q) * d, PIT.cy + Math.sin(q) * d, 8, rand(TAU), rand(80, 150), 2.2, { c: i % 3 ? '#ff9ac0' : '#ffffff', dark: MAT_COLS.dark, life: 0.24 }); }
    Sfx.play('matPluck'); Cam.shake(14, 0.35);
  }

  // The hunter's blow lands on the thread. A finisher or a skill goes straight through it.
  cutThread(n) {
    if (this.state !== 'reel' || !this.thread) return;
    const P = G.player;
    this.thread.hp -= n;
    Sfx.play('matWeb', 1);
    FX.bitBurst((P.x * 2 + this.x) / 3, (P.y * 2 + this.y) / 3, 50, 8, { speed: 200, up: 120, cols: SILK_BITS });
    if (this.thread.hp > 0) return;
    this.thread = null;
    Sfx.play('matSnap'); Cam.shake(7, 0.2);
    this.addStagger(14);
    if (this.state === 'reel') this.rest(MATRON.moves.pull.rec);
  }

  jar() {
    if (['climb', 'above', 'dart'].includes(this.state)) return false;
    this.queue = []; this.shapes = []; this.next = null; this.thread = null; this.planted = {}; this.caught = false; this.was = 0;
    if (Web.w) Web.w.pluck = null;
    if (this.sac && this.sac.state === 'stir') this.sac.state = 'shut';
    this.go('jar'); this.rig.squash(0.85);
  }
  knockDown(sec, kind = 'down') {
    this.z = 0; this.hidden = false; this.downT = sec; this.downKind = kind; this.queue = []; this.shapes = []; this.next = null; this.thread = null; this.planted = {}; this.caught = false; this.was = 0;
    if (Web.w) Web.w.pluck = null;
    if (this.sac && this.sac.state === 'stir') this.sac.state = 'shut';
    this.go('down');
    Sfx.play('matLand', 1); this.rig.squash(0.7);
    FX.dust(this.x, this.y, 18, null, { speed: 260, size: 12, life: 0.9 });
  }

  // ------------------------------------------------------------ being hit

  onPerfectDodged(opts) { this.addStagger(opts.counterable ? 45 : 15); }

  addStagger(v) {
    if (this.down || this.staged || this.hidden || ['climb', 'above', 'dart'].includes(this.state)) return;
    this.stagger += v * MATRON.grit;
    if (this.stagger >= PARTS.full) {
      this.stagger = PARTS.full;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); feel(5, this);
      FX.ring(this.x, this.y, 30, 260, '#ffe07a', 0.5, 8);
      this.knockDown(4 + holdFast(), 'stagger');
    }
  }

  // A blow from behind is on her spinnerets; from in front or the side, on that front leg.
  partFor(src) {
    const rel = angDiff(this.ang, angTo(this, src));
    return Math.abs(rel) > 2 ? 'spin' : rel > 0 ? 'legR' : 'legL';
  }

  takeHit(dmg, src, opts = {}) {
    if (['dying', 'corpse', 'intro', 'weaveGo', 'turn3'].includes(this.state) || this.hidden || this.z > 70) return null;
    const P = G.player, mine = src === P, front = Math.abs(angDiff(this.ang, angTo(this, src || P)));
    if ((this.state === 'lunge' || (this.state === 'dart' && this.t < 0.14) || lateCounter(this, opts)) && mine && opts.counter && front < COUNTER_ARC) {
      G.run.counters = (G.run.counters || 0) + 1;
      Sfx.play('counter'); Sfx.play('matScream', 1.2); feel(5, this);
      FX.ring(this.x, this.y, 20, 280, '#6ab8ff', 0.5, 10);
      FX.burst(this.head.x, this.head.y, 26, '#9fd0ff', { z: 70, speed: 480, life: 0.6 });
      P.gainAuth(AUTH.counter);
      this.hp -= dmg * 1.5;
      if (this.hp <= 0) this.die(); else this.knockDown(2.5, 'countered');
      return 'hit';
    }
    if (mine) this.struckAt = G.simTime;
    if (this.down) dmg *= 1.3;
    if (this.check && mine) this.check.v -= (opts.stagger || 1.5) * 1.6 + dmg / 38;
    if (mine) chipPart(this, this.partFor(P), dmg * partShare(this), opts.echo);
    this.hp -= dmg; this.flash = 0.07; this.hurtT = 0.16;
    const rel = angDiff(this.ang, opts.ang || 0);
    this.hitS = Math.sin(rel); this.hitF = Math.cos(rel);
    if ((opts.tier || 1) >= 2) FX.bitBurst(this.x - Math.cos(opts.ang || 0) * this.r * 0.7, this.y - Math.sin(opts.ang || 0) * this.r * 0.7, 50, 3 + (opts.tier || 1) * 2, { ang: opts.ang || 0, speed: 260, up: 200, cols: MAT_COLS.gore });
    this.rig.flinch(opts.ang || 0, 24);
    this.addStagger(mine ? opts.stagger || 1.5 : opts.stagger || 1);
    if (this.hp <= 0) this.die();
    return 'hit';
  }

  // (her legs are hit anywhere below the knee)
  partAt(name) {
    const J = this.rig.J;
    if (name === 'spin') return { x: J.abd.x, y: J.abd.y, u: J.abd.u, r: 48 };
    const [, k, f] = J[name === 'legR' ? 'l0' : 'l4'];
    return { x: (k.x + f.x) / 2, y: (k.y + f.y) / 2, u: ((k.u || 0) + (f.u || 0)) / 2, r: 44 };
  }
  breakPart(name) {
    const part = this.parts[name];
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); Sfx.play('matScream', 1.1); feel(5, this);
    const at = this.partAt(name);
    FX.burst(at.x, at.y, 30, name === 'spin' ? '#ffe4ee' : '#e6d6cc', { speed: 520, life: 0.9, size: 9, up: 380, grav: 800, z: (at.u || 0) + 20 });
    FX.bitBurst(at.x, at.y, (at.u || 0) + 20, 24, { speed: 400, up: 380, life: 0.9, cols: name === 'spin' ? MAT_COLS.gore : ['#fffaf0', '#b29fa4', '#3c2c40'] });
    if (name === 'spin' && !G.save.silkSkill && !G.trial) { G.save.silkSkill = true; learned('trap', 'LINK SKILL ACQUIRED'); writeSave(); }
  }

  // ------------------------------------------------------------ staged moments

  // There is nothing there. Then a shadow crosses the floor, stops in the middle, and grows.
  updateIntro(dt) {
    const t = this.t, home = { x: PIT.cx, y: PIT.cy - 130 };
    if (this.once('setup')) { Stage.letterbox(true); Stage.dim = 0.2; Stage.darken(0.16); this.hidden = true; this.z = 980; this.gloom = { x: PIT.cx + 520, y: PIT.cy + 60, r: 0 }; Sfx.play('matSkitter'); }
    const g = this.gloom, k = smooth(clamp((t - 0.4) / 1.5, 0, 1));
    if (g) { g.x = lerp(PIT.cx + 520, home.x, k); g.y = lerp(PIT.cy + 60, home.y, k) + Math.sin(k * Math.PI) * 120; g.r = lerp(50, 120, smooth(clamp((t - 1.5) / 1.6, 0, 1))) * clamp(t / 0.4, 0, 1); }
    if (t > 1.1 && this.once('run')) Sfx.play('matSkitter');
    this.x = home.x; this.y = home.y;
    if (t > 2) {
      if (this.once('thread')) Sfx.play('matThread');
      this.hidden = false;
      const q = clamp((t - 2) / 1.75, 0, 1);
      this.z = 760 * (1 - smooth(q));
    }
    if (t > 2.4) Stage.darken(0.06);
    if (t > 3.75 && this.once('land')) { this.gloom = null; this.z = 0; this.rig.squash(0.85); Sfx.play('matLand', 0); Cam.shake(8, 0.3); FX.dust(this.x, this.y, 14, null, { speed: 220, size: 11 }); }
    if (t > 4.3 && this.once('scream')) { Sfx.play('matScream'); Cam.shake(16, 0.7); FX.ring(this.x, this.y, 40, 620, MAT_COLS.edge, 0.9, 12); this.heat = 5; }
    if (t > 5.4) { Stage.letterbox(false); G.lockInput = false; this.gapT = 0.5; this.nextSet(); this.go('idle'); }
  }

  // She hangs herself over the middle and draws the great web in round the two of you. Whatever it
  // reaches, she plucks. Stopped in time, it springs back.
  updateWeave(dt) {
    const W = MATRON.weave, mid = { x: PIT.cx, y: PIT.cy };
    if (this.state === 'weaveGo') {
      if (this.once('start')) { Stage.letterbox(true); this.queue = []; Sfx.play('matClimb'); Sfx.play('matScream', 0.8); Web.clear(); }
      const t = this.t;
      if (t < 0.9) { const u = clamp((t - 0.25) / 0.65, 0, 1); this.z = 980 * u * u; this.hidden = this.z > 640; } else {
        this.x = mid.x; this.y = mid.y;
        this.hidden = t < 1.15;
        this.z = lerp(760, W.hang, smooth(clamp((t - 1.15) / 0.9, 0, 1)));
      }
      if (t > 1.5 && this.once('web')) { Sfx.play('matWeave'); Web.pull(PIT.R - 40, 200); Cam.shake(8, 0.4); }
      if (t > 2.3) {
        Stage.letterbox(false); this.go('weave');
        this.check = { v: 100, max: 100, time: W.time, left: W.time };
        Web.pull(W.to, (PIT.R - 40 - W.to) / W.time);
      }
      return;
    }
    const C = this.check;
    this.z = W.hang + Math.sin(this.rig.time * 2) * 4;
    if (!C) return;
    C.left -= dt;
    if (Math.floor(this.t / 0.9) !== Math.floor((this.t - dt) / 0.9)) Sfx.play('matReel');
    if (Math.random() < dt * 30) { const q = rand(TAU), r = Web.w.rim; FX.bit(PIT.cx + Math.cos(q) * r, PIT.cy + Math.sin(q) * r, { z: 4, vx: -Math.cos(q) * 80, vy: -Math.sin(q) * 80, vz: 60, cols: SILK_BITS }); }
    if (C.v <= 0) {
      this.check = null;
      G.run.staggers++; G.player.gainAuth(AUTH.stagger);
      Sfx.play('stagger'); Sfx.play('matSnap'); Sfx.play('matScream', 0.9); feel(5, this);
      for (let i = 0; i < 30; i++) { const q = i / 30 * TAU, d = rand(Web.w.rim, PIT.R - 30); FX.cut(PIT.cx + Math.cos(q) * d, PIT.cy + Math.sin(q) * d, 10, q, rand(90, 190), 2.4, { c: '#ffffff', dark: '#2a2032', life: 0.4 }); }
      Web.pull(W.torn, 700);
      this.toAct = 2;
      this.knockDown(3.6, 'torn');
    } else if (C.left <= 0) {
      this.check = null;
      this.z = 0; this.rig.squash(0.8); Sfx.play('matLand', 0); Cam.shake(10, 0.3);
      this.toAct = 2; this.shutting = true;
      this.begin('pluck'); this.T = W.tell; this.cut = W.dmg;
      Web.strum(this.x, this.y, this.T);
    }
  }

  // The veil comes off.
  updateTurn() {
    const t = this.t;
    if (this.once('start')) { Stage.letterbox(true); this.queue = []; Sfx.play('matHiss'); Stage.darken(0.34); }
    if (t > 1 && this.once('tear')) {
      this.bare = true; this.full = 0; this.heat = 5;
      const J = this.rig.J;
      Sfx.play('matTear'); Sfx.play('matScream', 0.7); Cam.shake(22, 0.9); feel(4, this);
      FX.ring(this.x, this.y, 40, 700, MAT_COLS.edge, 0.9, 14);
      if (this.red) MatRed.moult(this);   // (Red: the skin stays)
      for (const p of J ? [J.O, J.abd] : [this]) FX.bitBurst(p.x, p.y, (p.u || 60) + 40, 46, { speed: 520, up: 420, life: 1.2, cols: ['#ffffff', '#e6dcf0', '#9a8ab0'] });
    }
    if (t > 2.8) { Stage.letterbox(false); this.toAct = 3; this.endMove(); this.gapT = 0.3; }
  }

  die() {
    this.hp = 0; this.check = null; this.thread = null; this.shapes = []; this.next = null; this.planted = {};
    this.z = 0; this.hidden = false;
    G.lockInput = true;
    feel(6, this); Sfx.play('matScream', 0.6);
    FX.ring(this.x, this.y, 40, 600, '#ffffff', 0.8, 12);
    for (const e of G.enemies) if (e !== this && !e.dead) e.die({ tier: 3, ang: angTo(this, e) });
    G.hazards = []; G.projectiles = G.projectiles.filter(q => q.team !== 'foe');
    G.player.freed();
    for (const c of G.room.cages) if (c.state === 'stir') c.state = 'shut';
    Web.clear(); if (Web.w.rim < PIT.R) Web.pull(PIT.R + 1, 420);
    this.rollSide = pick([-1, 1]);
    this.go('dying');
  }
  // Over on her back, kicking; then every leg folds in, one after another.
  updateDying() {
    const t = this.t;
    if (t > 0.75 && this.once('over')) { Sfx.play('matLand', 1); Cam.shake(14, 0.4); FX.dust(this.x, this.y, 22, null, { speed: 300, size: 13, life: 1 }); }
    if (t > 1.9) { const n = Math.floor((t - 1.9) / 0.13); if (n < 8 && this.once('leg' + n)) Sfx.play('matStep'); }
    this.dark = smooth(clamp((t - 2.6) / 0.9, 0, 1));
    if (t > 2.8 && this.once('dark')) Sfx.play('matSigh');
    if (t > 4) { this.state = 'corpse'; onBossDead(); }
  }

  // ------------------------------------------------------------ Arise
  // Her own (arise.js). Black flame climbs the curled body, and what comes out of it opens one leg at a time.
  // Close, she wraps the line in silk and reels it in with her front legs, braced, a tug of war: more of it is
  // wound in silk each time. Free: she bites it through and drops away up a thread into the dark above. His:
  // she goes up her thread, comes down another, slowly, behind the hunter, and lays her front legs over his
  // shadow as if to keep him.

  get ariseOwn() { return true; }
  get ariseKeeps() { return true; }
  get ariseTimes() { const s = MAT_RISE.start(G.cine); return { howl: SURGE.top + s + MAT_RISE.keep, end: SURGE.top + s + MAT_RISE.keep + 1.8, ash: 1.6 }; }
  ariseY() { return this.shade ? this.shade.y : this.y; }
  ariseAshAt() { return this.shade || this; }
  ariseGrip(c) { const J = this.shade && this.shade.J && c.k > 2.3 && !c.willing ? this.shade.J : this.rig.J; return J ? { ...(J.head || J.O) } : null; }
  ariseOpen(c) { c.matEarly = true; Sfx.play('matHiss'); }
  ariseSurge(c, i, what) {
    if (what === 'tell') Sfx.play('matGather');
    if (what === 'land') { Sfx.play('matReel'); this.silk = Math.min(1, (this.silk || 0) + 0.34); if (this.shade) this.shade.flinch(angTo(G.player, this.shade), 40); }
    if (what === 'held') Sfx.play('matTear');
  }
  ariseBreak(c) {
    const p = G.player, a = angTo(this.shade || this, p);
    Sfx.play('matSnap'); Sfx.play('ariseBreak'); Cam.shake(12, 0.4);
    FX.flames.forEach(q => { q.life = Math.min(q.life, 0.25); });
    p.kx = Math.cos(a) * 300; p.ky = Math.sin(a) * 300; p.gest = null; p.hurtFwd = false;
    return true;
  }

  ariseStep(t, dt, c) {
    const J = this.rig.J;
    if (!J) return;
    if (t > 0.3 && t < 2.4 && !ariseBurnt(c)) {
      const h = clamp((t - 0.3) / 1.8, 0, 1);
      this.lick = (this.lick || 0) + dt * 50;
      for (; this.lick > 1; this.lick--) {
        const a = rand(TAU), R = rand(60, 96), back = Math.sin(a) < 0;
        FX.flame(this.x + Math.cos(a) * R, this.y + Math.sin(a) * R, { h: lerp(26, back ? 130 : 54, h) * rand(0.7, 1.2), w: rand(9, 15), life: rand(0.5, 0.9), rise: 30 + h * (back ? 90 : 30) });
      }
    }
    if (!this.shade) { this.shade = KITS.matron.rig(this.x, this.y, this.ang); this.ariseHome = { x: this.x, y: this.y }; }
    const S = this.shade, p = G.player, H = this.ariseHome, M2 = MAT_RISE;
    // her legs held at a point in the world (for laying them over his shadow)
    const legAt = (q, u) => { const dx = q.x - S.x, dy = q.y - S.y, cs = Math.cos(S.ang), sn = Math.sin(S.ang); return [(dx * cs + dy * sn) * ART_S, (-dx * sn + dy * cs) * ART_S, u]; };
    const unfold = () => {
      const up = smooth(clamp((t - 2.9) / 0.9, 0, 1)), hold = {}, order = [3, 7, 2, 6, 1, 5, 0, 4];
      order.forEach((leg, i) => { if (t < 2.75 + i * 0.13) { const a = S.angs[leg]; hold[leg] = [Math.cos(a) * 24, Math.sin(a) * 24, -10]; } });
      return S.pose({ crouch: lerp(20, 0, up), abd: 0.4 * (1 - up), tip: -0.2 * (1 - up), palp: up * 0.5, a: up, hold: Object.keys(hold).length ? hold : null, k: 1.6 });
    };
    // braced, the line in her front legs, reeling: in (0 to 1) how far her legs have drawn it in
    const reel = (back, inn) => S.pose({ crouch: 6 + back * 6, tip: -0.08 - back * 0.25, abd: 0.15 + back * 0.2, jaw: 0.3, palp: 0.8, hold: { 0: [lerp(40, 22, inn), 16, lerp(16, 26, inn)], 4: [lerp(36, 20, 1 - inn), -16, lerp(26, 16, inn)] }, k: 1.8 });
    let pose;
    this.thread = null;
    if (!c || c.willing || c.kind === 'won') {
      const st = M2.start(c), r = t - SURGE.top - st, spot = this.ariseSpot || (this.ariseSpot = { x: p.x + (H.x > p.x ? -1 : 1) * 30, y: p.y - 58 });
      if (t < SURGE.top + st && (!c || c.willing)) { pose = unfold(); S.z = 0; }
      else if (r < M2.up) {
        // up her thread, into the dark
        const q = easeIn(clamp(r / M2.up, 0, 1));
        S.x = H.x; S.y = H.y; S.z = q * 520; pose = S.pose({ legs: 'curl', k: 1.4 }); this.thread = { x: S.x, y: S.y };
      } else if (r < M2.up + M2.down) {
        // and down another, slowly, behind him
        const q = smooth(clamp((r - M2.up) / M2.down, 0, 1));
        S.x = spot.x; S.y = spot.y; S.z = (1 - q) * 520; S.ang = angTo(S, p); pose = S.pose({ legs: q < 0.85 ? 'drop' : 'walk', k: 1.2 }); this.thread = { x: S.x, y: S.y };
      } else {
        // her front legs laid over his shadow
        S.z = 0; S.ang = angTo(S, p);
        const q = smooth(clamp((r - M2.up - M2.down) / 0.5, 0, 1)), a = angTo(S, p);
        const l = { x: p.x + Math.cos(a + 1.3) * 26, y: p.y + Math.sin(a + 1.3) * 18 }, rr = { x: p.x + Math.cos(a - 1.3) * 26, y: p.y + Math.sin(a - 1.3) * 18 };
        pose = S.pose({ crouch: 4 * q, tip: 0.1 * q, palp: 0.6, jaw: t > this.ariseTimes.howl ? 0.6 : 0, hold: q > 0.05 ? { 0: legAt(rr, lerp(20, -8, q)), 4: legAt(l, lerp(20, -8, q)) } : null, k: 1.2 });
      }
    } else if (c.kind === 'lost') {
      // she bites it through and drops away up a thread into the dark
      const f = c.t - SURGE.turn;
      if (f < 0.25) pose = S.pose({ crouch: 8, tip: -0.3, jaw: 1, palp: 1, k: 3 });
      else { const q = easeIn(clamp((f - 0.35) / 1.1, 0, 1)); S.z = q * 560; pose = S.pose({ legs: 'curl', k: 1.6 }); this.thread = { x: S.x, y: S.y }; }
    } else {
      const sg = surgeAt(c.t);
      S.ang = angTo(S, p);
      if (t < 2.3 && !c.matEarly) pose = unfold();
      else if (!sg) pose = reel(0.8, 0.5 + Math.sin(c.t * 9) * 0.2);
      else if (sg.hit < 0) pose = reel(0.3 + sg.q * 0.5, 1 - sg.q);
      else { const d = Math.exp(-sg.hit * 5); pose = reel(0.4 + 0.5 * d, Math.min(1, sg.hit * 4)); }
      const lead = c.surges.reduce((a, q) => a + (q.done === 'held' ? 1 : q.done === 'slip' ? -0.6 : 0), 0), a = angTo(H, p);
      S.x = H.x + Math.cos(a) * lead * 14; S.y = H.y + Math.sin(a) * lead * 14;
    }
    S.vx = S.vy = 0;
    S.t = pose;
    S.update(dt);
  }
  drawArise(ctx, t, c) {
    let a = clamp((t - 2.2) / 0.5, 0, 1);
    const f = c && c.kind === 'lost' ? c.t - SURGE.turn : -9, gone = f > 0 ? smooth(clamp((f - 1.2) / 0.5, 0, 1)) : 0;
    if (c && !c.willing && c.kind !== 'won') a = Math.max(a, c.t > SURGE.fire ? 0.55 : 0);
    this.corpseFade = (1 - a) * (1 - (f > 0 ? smooth(clamp((f - 0.5) / 1, 0, 1)) : 0));
    const S = this.shade, L = PixLayer.begin(ctx), P = (x, y, u) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
    // the thread she climbs, from her up into the dark
    if (this.thread && S) { const [x, y0] = P(S.x, S.y, S.z + 30), [, y1] = P(S.x, S.y, S.z + 900); for (let y = y1; y < y0; y++) L.dot(x, y, PK(y % 7 < 5 ? '#b8b2c8' : '#5a5468')); }
    // silk wound round the line, more each surge, out from her towards him
    if (c && this.silk > 0 && c.sever < 0 && S && S.J && !c.willing) {
      const g = this.ariseGrip(c), h = G.player.rig.spr && G.player.rig.spr.hand;
      if (g && h) {
        const [x0, y0] = P(g.x, g.y, g.u), x1 = Math.round(scrX(G.player.x, G.player.y) * ART_S) + h.x, y1 = Math.round(scrY(G.player.x, G.player.y, G.player.z) * ART_S) + h.y, n = Math.hypot(x1 - x0, y1 - y0) * 0.45 * this.silk;
        for (let i = 0; i < n; i++) { const k = i / Math.hypot(x1 - x0, y1 - y0), x = Math.round(lerp(x0, x1, k)), y = Math.round(lerp(y0, y1, k) + Math.sin(k * Math.PI) * 6), w = (i % 4 < 2 ? 2 : 1) + (i < n * 0.4 ? 1 : 0); L.row(x, y - w, 1, PK('#e8e4f0')); L.row(x, y + w, 1, PK('#8a849c')); if (i % 3 === 0) L.dot(x, y, PK('#ffffff')); }
      }
    }
    L.end();
    if (S && S.J && a > 0) pixMon(ctx, S.J, G.settings.style, KITS.matron, { rig: S, m: { lit: 4, full: 1 }, shadow: true, alpha: Math.ceil(a * (1 - gone) * 8) / 8, eyeBright: 1.5 + a, light: this.lit && this.lit.light, fast: true });
  }

  // ------------------------------------------------------------ animation

  // Where a spot on the floor is, measured from her body, for a leg to be held there.
  reachFor(x, y, u = 3) {
    const J = this.rig.J;
    if (!J) return [58, 0, -30];
    const v = { x: x - J.O.x, y: y - J.O.y, u: u - J.O.u }, on = w => (v.x * w.x + v.y * w.y + v.u * w.u) * ART_S;
    return [on(J.bF), on(J.bS), on(J.bU)];
  }

  animate(dt) {
    const R = this.rig, st = this.state, t = this.t, n = R.time, jump = this.hidden || Math.hypot(this.x - this.lx, this.y - this.ly) > 60;
    const vx = jump ? 0 : (this.x - this.lx) / dt, vy = jump ? 0 : (this.y - this.ly) / dt;
    this.lx = this.x; this.ly = this.y;
    R.x = this.x; R.y = this.y; R.z = this.z; R.vx = vx; R.vy = vy; R.ang = this.ang;
    const ease = (a, b) => smooth(clamp((t - a) / (b - a), 0, 1)), fe = R.feet, k = clamp(t / this.T, 0, 1), lock = this.locked ? Math.sin(n * 70) * 0.02 : 0;
    const whole = i => !(i === 0 && this.parts.legR.broken) && !(i === 4 && this.parts.legL.broken);
    const up = s => [50, s * 48, 56 + lock * 60], cocked = s => [30, s * 36, 62 + lock * 90];
    let p;
    switch (st) {
      case 'intro':
        p = t < 3.7 ? { legs: 'drop', tip: -1.05 + Math.sin(t * 2.2) * 0.06, yaw: Math.sin(t * 1.3) * 0.35, abd: 0.45, palp: 0.6, jaw: 0.1, a: 0.3, k: 1.4 }
          : t < 4.25 ? { crouch: 9, abd: -0.1, jaw: 0.2, k: 2.4 }
            : { tip: 0.46 + Math.sin(n * 40) * 0.02, fwd: -8, crouch: -3, jaw: 1, palp: 1, a: 1, abd: -0.26, hold: { 0: up(1), 4: up(-1) }, k: t < 4.5 ? 3 : 1.4 };
        break;
      case 'stabs': {
        const S = MATRON.moves.stabs, big = this.n === this.N - 1 && this.legs() === 2, sd = this.side * (this.n % 2 && this.legs() === 2 ? -1 : 1), leg = sd > 0 ? 0 : 4, q = t - this.T, c = this.shapes[0], go = q > -0.09, hold = {};
        // the one that struck last stays in the floor until she needs it
        if (t < this.T * 0.42) for (const i in this.planted) hold[i] = this.reachFor(...this.planted[i]);
        if (big) { hold[0] = go ? this.reachFor(c.x - Math.sin(this.aim) * -30, c.y + Math.cos(this.aim) * -30) : t > 0.2 ? cocked(1) : hold[0] || up(1); hold[4] = go ? this.reachFor(c.x - Math.sin(this.aim) * 30, c.y + Math.cos(this.aim) * 30) : t > 0.2 ? cocked(-1) : hold[4] || up(-1); } else hold[leg] = go ? this.reachFor(c.x, c.y) : t > 0.14 ? cocked(sd) : up(sd);
        if (!whole(0)) delete hold[0]; if (!whole(4)) delete hold[4];
        p = go ? { tip: -0.2, roll: big ? 0 : -sd * 0.14, fwd: 14, crouch: 8, jaw: 0.6, abd: 0.35, a: 1, hold, k: 4.6 }
          : { tip: (big ? 0.5 : 0.24) + lock, roll: big ? 0 : sd * 0.2, yaw: big ? 0 : -sd * 0.12, fwd: big ? -12 : -5, crouch: big ? -5 : 0, jaw: 0.4 + k * 0.6, palp: 1, a: 1, abd: -0.2, abs: big ? 0 : sd * 0.12, hold, k: t < 0.12 ? 2.6 : 1.5 };
        break;
      }
      case 'spit': {
        // the abdomen swings right over her back and points down the line
        const q = t - this.T;
        p = q > -0.07 ? { crouch: 4, fwd: 4, tip: -0.42, abd: 2.3, jaw: 0.8, a: 1, k: 4.4 } : { crouch: 5 - k * 4, fwd: -4, tip: -0.2 - k * 0.2 + lock, abd: 0.5 + smooth(Math.min(1, k * 1.6)) * 1.35 + lock * 3, abs: Math.sin(n * 18) * 0.05 * k, jaw: 0.3, a: 1, k: 1.3 };
        break;
      }
      case 'pull': p = t > this.T - 0.07 ? { tip: 0.05, fwd: 12, crouch: 3, jaw: 1, palp: 1, hold: { 0: [66, 10, 8], 4: [66, -10, 8] }, k: 4 } : { tip: 0.2 + lock, fwd: -8 * k, crouch: 4, jaw: 0.5 + k * 0.5, palp: 0.4 + Math.sin(n * 30) * 0.4, abd: -0.3, a: 0.6, hold: { 0: [40, 8 + Math.sin(n * 16) * 6, 16 + Math.cos(n * 16) * 6], 4: [40, -8 + Math.sin(n * 16) * 6, 16 - Math.cos(n * 16) * 6] }, k: 1.4 }; break;
      case 'reel': {
        // hand over hand
        const q = t / 0.42 * Math.PI, a = Math.sin(q), b = -a;
        p = { tip: 0.22 + Math.abs(a) * 0.08, fwd: -8, crouch: 4, jaw: 0.5 + Math.abs(a) * 0.5, palp: 0.6, abd: -0.2, a: 1, hold: { 0: [54 + a * 16, 12, 14 + Math.max(0, -Math.cos(q)) * 10], 4: [54 + b * 16, -12, 14 + Math.max(0, Math.cos(q)) * 10] }, k: 2 };
        break;
      }
      case 'bite': p = t > this.T - 0.08 ? { tip: -0.36, fwd: 24, crouch: 9, jaw: t > this.T - 0.03 ? 0 : 1, abd: 0.4, a: 1, hold: { 0: [70, 38, -24], 4: [70, -38, -24] }, k: 4.6 } : { tip: 0.5 * Math.min(1, k * 1.8) + lock, fwd: -13 * Math.min(1, k * 1.6), crouch: -2, jaw: Math.min(1, k * 1.6), palp: 1, a: 1, abd: -0.3, hold: { 0: [34, 22, 64], 4: [34, -22, 64] }, k: 1.6 }; break;
      case 'lunge': p = { tip: -0.1 + lock, fwd: -16 * smooth(k), crouch: 15 * smooth(Math.min(1, k * 1.5)), jaw: 0.4 + 0.6 * k, palp: 0.1, abd: 0.12, abs: Math.sin(n * 26) * 0.06, a: 1, k: 1.5 }; break;
      case 'dart': p = { tip: -0.12, fwd: 16, crouch: 10, jaw: 1, palp: 0, abd: 0.5, a: 1, hold: { 0: [78, 26, -8], 4: [78, -26, -8] }, k: 5 }; break;
      case 'climb': p = t < this.climbT * 0.35 ? { crouch: 17, abd: -0.3, tip: 0.1, jaw: 0.6, a: 1, k: 2.2 } : { legs: 'leap', tip: 0.9, abd: 0.2, jaw: 0.5, a: 1, k: 3.6 }; break;
      case 'above': p = { legs: 'drop', tip: -0.1, abd: 0.35, jaw: 1, palp: 1, a: 1, k: 5 }; break;
      case 'spring': p = { crouch: 20 * (1 - ease(0.32, 0.5)), abd: -0.35, tip: 0.06, jaw: 0.8, a: 1, k: t < 0.12 ? 5 : 2 }; break;
      case 'splay': {
        // every leg has shot out from under her, and it takes her a while to find them
        const e = ease(this.downT - 0.55, this.downT), tr = Math.sin(n * 24) * 0.04, hold = {};
        if (e < 0.5) R.angs.forEach((a, i) => { const w = t < 0.5 ? 0 : Math.sin(n * 9 + i * 2.1) * 5; hold[i] = [Math.cos(a) * (76 + w), Math.sin(a) * (76 + w), -12 + Math.max(0, w) * 1.4]; });
        p = { crouch: 24 * (1 - e), tip: -0.14 * (1 - e) + tr, roll: t < 0.5 ? 0.12 : Math.sin(n * 5) * 0.05, abd: -0.12, abs: tr * 3, jaw: 0.6 + Math.sin(n * 14) * 0.3, palp: 0.2, hold: e < 0.5 ? hold : null, k: t < 0.12 ? 5 : 1.6 };
        break;
      }
      case 'pluck': {
        // both front legs on the threads, drawn slowly back; then let go
        const q = t - this.T, back = smooth(Math.min(1, k * 1.2));
        p = q > -0.07 ? { tip: 0.5, fwd: -10, crouch: -4, jaw: 1, palp: 1, a: 1, abd: -0.3, hold: { 0: up(1), 4: up(-1) }, k: 5 } : { tip: -0.12 + lock, fwd: 8 - back * 12, crouch: 7, jaw: 0.3 + k * 0.5, palp: 0.3, a: 1, abd: 0.15 + back * 0.2, hold: { 0: [76 - back * 24, 24 - back * 8, -22], 4: [76 - back * 24, -24 + back * 8, -22] }, k: 1.3 };
        break;
      }
      case 'net': {
        const q = t - (this.T - MATRON.moves.net.lock), w = Math.sin(n * 12) * 8;
        p = q > -0.08 ? { tip: 0.06, fwd: q < 0.2 ? 14 : 0, crouch: 4, jaw: 1, palp: 0.6, a: 1, hold: q < 0.3 ? { 0: [80, 34, 24], 4: [80, -34, 24] } : null, k: q < 0.2 ? 4.4 : 1.2 }
          : { tip: 0.34 + lock, fwd: -9, crouch: -1, jaw: 0.5, palp: 0.8 + Math.sin(n * 34) * 0.2, abd: 1 - k * 0.4, a: 0.8, hold: { 0: [42, 26 + w, 38 - w], 4: [42, -26 + w, 38 + w] }, k: 1.6 };
        break;
      }
      case 'barbs': { const r = Math.sin(n * 40) * 9; p = t > this.T - 0.06 ? { crouch: 2, tip: 0.14, abd: 0.1, jaw: 1, a: 2, hold: { 3: [-70, 34, 24], 7: [-70, -34, 24] }, k: 4.6 } : { crouch: 10, fwd: 2, tip: -0.3, abd: 0.8, abs: Math.sin(n * 20) * 0.12, jaw: 0.7, palp: 0.2, a: 1 + k, hold: { 3: [-52 + r, 22, 40], 7: [-52 - r, -22, 40] }, k: 1.6 }; break; }
      case 'cage': {
        // every leg drawn in under her and the abdomen cocked high: a coiled ball. Then a hop with the
        // legs flung out and up like her crown, and all of them down at once
        const S = MATRON.moves.cage, q = t - this.T, hold = {}, nd = this.needles(), tr = this.locked ? Math.sin(n * 70) : 0;
        if (q >= -0.03) {
          for (const e of nd) if (whole(e.i)) hold[e.i] = this.reachFor(e.x, e.y);
          p = { crouch: 13, tip: -0.08, abd: -0.12, jaw: 1, palp: 0.2, a: 1.4, hold, k: 6 };
        } else if (q > -0.13) {
          R.angs.forEach((a, i) => { if (whole(i)) hold[i] = [Math.cos(a) * 64, Math.sin(a) * 74, 26]; });
          p = { lift: 22, crouch: -2, tip: 0.22, abd: 0.25, jaw: 1, palp: 1, a: 1.4, hold, k: 6 };
        } else {
          const c = smooth(Math.min(1, t / S.coil));
          for (const e of nd) if (whole(e.i)) { const d = lerp(125, 104, c), a = e.a; hold[e.i] = this.reachFor(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d); }
          p = { crouch: 19 * c + tr * 0.6, tip: -0.12 * c, abd: 0.38 * c + tr * 0.04, abs: Math.sin(n * 22) * 0.04 * c, jaw: 0.3 + k * 0.7, palp: 1, a: 1, hold, k: t < S.coil ? 3 : 2 };
        }
        break;
      }
      case 'venom': {
        // front legs braced wide on the floor, head tipped up and the abdomen pumping; a snap of the head with each gob
        const S = MATRON.moves.venom, q = t - this.T, brace = {}, last = q < 0 ? -1 : Math.min(this.N - 1, Math.floor(q / S.every)), since = q - last * S.every;
        for (const [i, s] of [[0, 1], [4, -1]]) if (whole(i)) { const a = this.ang + s * 0.95; brace[i] = this.reachFor(this.x + Math.cos(a) * 150, this.y + Math.sin(a) * 150); }
        // (rearing with the head right back, the abdomen low behind; each gob whips the head forward and down)
        const e = smooth(Math.min(1, k * 1.6));
        if (q < 0) p = { crouch: -2 * e, fwd: -8 * e, tip: 0.56 * e + Math.sin(n * 20) * 0.03 * k, abd: -0.32 * e + Math.sin(n * 16) * 0.12 * k, abs: Math.sin(n * 8) * 0.05, jaw: 0.3 + k * 0.7, palp: 0.6 + Math.sin(n * 30) * 0.3, a: 1, hold: brace, k: t < 0.15 ? 3 : 1.8 };
        else if (since < 0.1 && last < this.N) p = { crouch: 5, fwd: 12, tip: 0.08, abd: 0.1, jaw: 1, palp: 0.2, a: 1.4, hold: brace, k: 6 };
        else p = { crouch: 0, fwd: -4, tip: 0.44, abd: -0.24 + Math.sin(n * 16) * 0.08, jaw: 0.8, palp: 0.7, a: 1, hold: brace, k: 3 };
        break;
      }
      // (the four new moves: she gathers silk; she runs with her forelegs up; her skin stands dead still, then she falls)
      case 'cradle': p = t > this.T - 0.07 ? { tip: 0.05, fwd: 12, crouch: 3, jaw: 1, palp: 1, a: 1, k: 5 } : { tip: 0.32, fwd: -6, crouch: 5, jaw: 0.5 + Math.sin(n * 26) * 0.2, palp: 1, abd: 0.4, a: 1, k: 2 }; break;
      case 'rope': p = this.ph === 0 ? (t > this.T - 0.07 ? { tip: 0.05, fwd: 12, crouch: 3, jaw: 1, palp: 1, a: 1, k: 5 } : { tip: 0.3, fwd: -6, crouch: 5, jaw: 0.6, palp: 1, abd: 0.4, a: 1, k: 2 })
        : this.ph === 1 ? (t > this.T - 0.08 ? { tip: -0.3, fwd: 20, crouch: 9, jaw: 0.4, palp: 0, a: 1, k: 6 } : { tip: 0.22, fwd: 4, crouch: 2, jaw: 0.7, palp: 1, a: 1, k: 3 })
          : (t > this.T - 0.07 ? { tip: -0.2, fwd: -10, crouch: 8, jaw: 1, palp: 0, abd: 0.5, a: 1, k: 6 } : { tip: 0.12, fwd: -4, crouch: 12, jaw: 0.5, palp: 1, abd: -0.2, a: 1, k: 2.4 });
        break;
      case 'loom': p = this.ph === 0 ? (t > this.T - 0.07 ? { tip: 0.05, fwd: 12, crouch: 3, jaw: 1, palp: 1, a: 1, k: 5 } : { tip: 0.34, fwd: -8, crouch: 5, jaw: 0.6, palp: 1, abd: 0.5, a: 1, k: 2 })
        : this.ph === 1 ? { tip: -0.06, fwd: 6, crouch: 12, jaw: 0.6, palp: 1, a: 1, k: 3 } : { tip: -0.12, fwd: 16, crouch: 10, jaw: 1, palp: 0, abd: 0.5, a: 1, k: 5 };
        break;
      case 'dress': p = this.husk ? { tip: 0.42, fwd: -6, crouch: -3, jaw: 0.5, palp: 0, a: 1, k: 1.4 } : { legs: 'drop', tip: -0.1, abd: 0.35, jaw: 1, palp: 1, a: 1, k: 5 }; break;
      case 'brood': p = { tip: 0.4, fwd: -6, crouch: -3, jaw: 0.6 + Math.sin(n * 30) * 0.4, palp: 1, a: 1, abd: 0.3 + Math.sin(n * 34) * 0.1, hold: { 0: [40, 34, 34 + Math.sin(n * 26) * 12], 4: [40, -34, 34 - Math.sin(n * 26) * 12] }, k: 1.8 }; break;
      case 'weaveGo': p = t < 0.9 ? { legs: t < 0.25 ? 'walk' : 'leap', crouch: t < 0.25 ? 16 : 0, tip: 0.6, a: 1, jaw: 0.6, k: 3 } : { legs: 'drop', tip: -1.15, abd: 0.4, a: 0.6, jaw: 0.4, k: 2 }; break;
      case 'weave': {
        // head down on her thread, pulling it in with four of her legs
        const q = Math.sin(t * 5), hold = { 0: [56 + q * 13, 26, 24], 4: [56 - q * 13, -26, 24], 1: [30 - q * 10, 62, 18 - q * 8], 5: [30 + q * 10, -62, 18 + q * 8] };
        p = { legs: 'drop', tip: -1.15 + Math.sin(t * 2.1) * 0.05, yaw: Math.sin(t * 1.1) * 0.4, abd: 0.4 + Math.sin(t * 5) * 0.08, jaw: 0.5 + Math.sin(t * 9) * 0.3, palp: 0.7, a: 1, hold, k: 1.6 };
        break;
      }
      case 'turn3': p = t < 1 ? { tip: 0.1 - ease(0, 0.8) * 0.3, crouch: 8 * ease(0, 0.8), jaw: 0.3, palp: 0.2, abd: 0.3, a: 1, hold: { 0: [-6, 12 + Math.sin(n * 18) * 3, 34], 4: [-6, -12 + Math.sin(n * 18) * 3, 34] }, k: 1.4 }
        : { tip: 0.52 + Math.sin(n * 44) * 0.03, fwd: -9, crouch: -5, jaw: 1, palp: 1, a: 1.6, abd: -0.3, hold: { 0: up(1), 4: up(-1) }, k: t < 1.2 ? 4.6 : 1.6 }; break;
      case 'recover': {
        const e = ease(0.1, Math.max(0.3, this.recoverT)), hold = {};
        if (t < this.recoverT * 0.45) for (const i in this.planted) if (whole(+i)) hold[i] = this.reachFor(...this.planted[i]);
        p = { crouch: 5 * (1 - e), fwd: 8 * (1 - e), tip: -0.1 * (1 - e), jaw: 0.2 + Math.abs(Math.sin(n * 12)) * 0.25, palp: 0.3, abd: 0.12, hold: Object.keys(hold).length ? hold : null, k: 1.1 };
        break;
      }
      case 'jar': {
        // rears away from it, drops on to bent legs, and shivers
        const sd = this.hitS > 0 ? 1 : -1, on = ease(0.55, PARTS.jar);
        p = t < 0.16 ? { tip: 0.4, roll: sd * 0.2, crouch: -3, fwd: -8, jaw: 1, palp: 1, abd: 0.35, a: 0.6, k: 4.4 }
          : t < 0.38 ? { tip: -0.06, roll: -sd * 0.1, crouch: 11, fwd: -4, jaw: 0.8, palp: 0.7, abd: -0.1, abs: -sd * 0.12, a: 0.4, k: 2.4 }
            : { tip: (-0.08 + Math.sin(n * 31) * 0.025) * (1 - on), roll: Math.sin(n * 27) * 0.04 * (1 - on), crouch: 9 * (1 - on), jaw: 0.5 + Math.sin(n * 9) * 0.25, palp: 0.4, abd: 0.1, abs: Math.sin(n * 5) * 0.1, k: 1.5 };
        break;
      }
      case 'down': {
        // thrown off her feet, then up again a leg at a time
        const e = ease(this.downT - 0.6, this.downT), sd = this.hitS > 0 ? 1 : -1;
        p = t < 0.16 ? { tip: 0.34, roll: sd * 0.35, crouch: 4, jaw: 1, palp: 1, abd: 0.4, k: 4.6 }
          : { crouch: 23 * (1 - e), roll: sd * (0.3 + Math.sin(n * 6) * 0.06) * (1 - e), tip: (-0.1 + Math.sin(n * 10) * 0.03) * (1 - e), abd: -0.1, abs: Math.sin(n * 4) * 0.1, jaw: 0.5 + Math.sin(n * 9) * 0.25, palp: 0.3, a: 0.4, hold: e < 0.4 ? { 0: [30, 46, -18 + Math.max(0, Math.sin(n * 7)) * 12], 4: [34, -44, -16 + Math.max(0, Math.sin(n * 7 + 2)) * 12], 2: [-30, 58, -20] } : null, k: 1.7 };
        break;
      }
      case 'dying': case 'corpse': {
        const q = st === 'corpse' ? 9 : t, hold = {}, s = this.rollSide || 1, over = smooth(clamp((q - 0.35) / 0.45, 0, 1));
        if (q > 0.5) R.angs.forEach((a, i) => { const f = smooth(clamp((q - 1.9 - ((i * 3) % 8) * 0.13) / 0.35, 0, 1)), w = (1 - f) * 12; hold[i] = [Math.cos(a) * lerp(52, 22, f) + Math.sin(n * 21 + i * 2.1) * w, Math.sin(a) * lerp(52, 20, f), lerp(-46, -34, f) + Math.cos(n * 24 + i * 1.7) * w]; });
        p = q < 0.35 ? { tip: 0.5, roll: s * 0.4, crouch: -4, jaw: 1, palp: 1, a: 1, abd: 0.3, hold: { 0: up(1), 4: up(-1) }, k: 4 } : { roll: Math.PI * s * over, lift: Math.sin(Math.PI * clamp((q - 0.35) / 0.45, 0, 1)) * 16, crouch: 16, jaw: q < 2.6 ? 0.8 : 0.3, palp: 0.1, abd: 0.1, hold, k: q < 2.2 ? 2.6 : 1.4 };
        break;
      }
      default: {
        // her front legs feel the air ahead of her, and never quite stop
        const a = Math.sin(n * 2.7), b = Math.sin(n * 2.7 + 2), feel = { 0: [62, 20 + a * 5, -2 + Math.max(0, a) * 16], 4: [62, -20 + b * 5, -2 + Math.max(0, b) * 16] };
        if (!whole(0)) delete feel[0]; if (!whole(4)) delete feel[4];
        p = fe.on ? { crouch: 1.5 + fe.bob, tip: 0.04 + fe.bob * 0.03, abd: 0.04 + fe.bob * 0.05, abs: fe.sway * 0.1, palp: 0.3, jaw: 0.15, a: 0.3, hold: feel, k: 1.3 }
          : { crouch: Math.sin(n * 1.5) * 1.2, tip: 0.05, abd: 0.06 + Math.sin(n * 1.5 + 0.8) * 0.06, abs: Math.sin(n * 0.8) * 0.09, palp: 0.3 + Math.sin(n * 5) * 0.2, jaw: 0.15 + Math.max(0, Math.sin(n * 1.1)) * 0.25, a: 0.3, hold: feel, k: 0.9 };
      }
    }
    if (this.red) p = MatRed.pose(this, t, k) || p;
    if (this.hurtT > 0 && !this.down) { const q = this.hurtT / 0.16; p.tip = (p.tip || 0) - this.hitF * 0.06 * q; p.roll = (p.roll || 0) + this.hitS * 0.08 * q; }
    R.t = R.pose(p);
    R.update(dt);
  }

  // ------------------------------------------------------------ drawing

  drawGround(ctx) {
    const s = this.state, M0 = MATRON.moves;
    if (this.gloom && this.gloom.r > 2) this.drawGloom(ctx, this.gloom.x, this.gloom.y, this.gloom.r);
    if (s === 'dress') this.drawGloom(ctx, this.dp.x, this.dp.y, lerp(50, 112, clamp(this.t / this.T, 0, 1)));
    if (['stabs', 'spit', 'pull', 'bite', 'lunge', 'net', 'barbs', 'above', 'cage', 'cradle', 'rope', 'loom', 'dress'].includes(s) && !(s === 'loom' && this.ph === 2)) {
      const k = clamp(this.t / this.T, 0, 1);
      for (const q of this.shapes) Shape.draw(ctx, q, k, s === 'lunge' ? '90,170,255' : undefined);
      if (this.next) Shape.draw(ctx, this.next, 0, undefined, 'next');
      if (s === 'stabs' && this.n + 1 < this.N) Shape.draw(ctx, this.spot(this.n + 1), 0, undefined, 'next');
    }
    if (s === 'above') this.drawGloom(ctx, this.x, this.y, lerp(50, 112, clamp(this.t / this.T, 0, 1)));
    if (s === 'dart') Shape.draw(ctx, this.run, 1, '90,170,255');
    if (s === 'pluck') Web.drawMark(ctx);
    if (this.red) MatRed.drawGround(ctx, this);
    if (s === 'weave' && this.check) { const r = MATRON.weave.to; markDashes(PixLayer.begin(ctx), shapePts(Shape.circle(PIT.cx, PIT.cy, r)), packRGB(255, 90, 80, 150), 5); PixLayer.end(); }
  }
  // Her shadow, with every leg in it.
  drawGloom(ctx, x, y, r) {
    const L = PixLayer.begin(ctx), t = Math.floor(G.time * 12) / 12, at = (a, d) => [scrX(x + Math.cos(a) * d, 0) * ART_S, scrY(0, y + Math.sin(a) * d) * ART_S], col = packRGB(8, 2, 12, 235), soft = packRGB(8, 2, 12, 120);
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * TAU + Math.sin(t * 2 + i * 2) * 0.1, k = at(a + 0.12, r * 0.95), e = at(a, r * (1.45 + Math.sin(t * 5 + i * 1.9) * 0.08)), o = at(a, r * 0.3);
      for (const d of [0, 1, 2]) { L.line(o[0] + d, o[1], k[0] + d, k[1], col); if (d < 2) L.line(k[0] + d, k[1], e[0], e[1], col); }
    }
    L.oval(scrX(x, y) * ART_S, scrY(x, y) * ART_S, r * 0.72 * ART_S, r * 0.72 * TILT * ART_S, soft);
    L.oval(scrX(x, y) * ART_S, scrY(x, y - r * 0.2) * ART_S, r * 0.55 * ART_S, r * 0.62 * TILT * ART_S, col);
    L.oval(scrX(x, y) * ART_S, scrY(x, y + r * 0.42) * ART_S, r * 0.3 * ART_S, r * 0.34 * TILT * ART_S, col);
    L.end();
  }

  draw(ctx, alpha = 1) {
    const J = this.rig.lerpJ(alpha);
    if (!J || this.hidden) return;
    const s = this.state, blue = s === 'lunge' || s === 'dart', hang = (['climb', 'weaveGo', 'weave'].includes(s) || (s === 'intro' && this.t < 3.8)) && this.z > 4;
    if (hang) {
      const x = scrX(J.abd.x, J.abd.y), y = scrY(J.abd.x, J.abd.y, J.abd.u + 20), P = 1 / ART_S;
      ctx.fillStyle = 'rgba(255,246,252,0.85)'; ctx.fillRect(Math.round(x / P) * P, y - 1100, P, 1100);
      ctx.fillStyle = 'rgba(120,104,140,0.7)'; ctx.fillRect((Math.round(x / P) + 1) * P, y - 1100, P, 1100);
    }
    let tint = null;
    if (this.flash > 0) tint = { color: this.flash > 0.5 ? '#ffffff' : '#ffd4e4', a: this.flash > 0.5 ? 1 : Math.min(0.2, this.flash * 4) };
    else if (this.husk) tint = { color: '#d8cce0', a: 0.42 };   // (Empty Dress: the skin she left, pale and dark-eyed)
    else if (blue) tint = { color: '#2a7ce8', a: 0.14 + Math.abs(Math.sin(this.t * 22)) * 0.34 };
    else tint = MatRed.tint(this);   // (Red: a red cast over her)
    pixMon(ctx, J, G.settings.style, KITS.matron, {
      rig: this.rig, ...this.lit, light: this.lit && this.lit.light && { ...this.lit.light, shade: this.lit.light.shade * 0.5 },
      m: { lit: Math.round(this.heat), bare: this.bare, full: this.full, legR: this.parts.legR.broken, legL: this.parts.legL.broken, spin: this.parts.spin.broken, dark: this.dark > 0.6 },
      alpha: s === 'corpse' && this.corpseFade !== undefined ? this.corpseFade : 1, tint,
      eyeBright: this.dark > 0.5 || this.husk ? 0 : this.down ? 0.5 : 1 + (this.heat - 1) * 0.12,
      cue: [s, this.n, this.locked ? 1 : 0, Math.round(this.heat), this.bare ? 1 : 0, this.parts.legR.broken ? 1 : 0, this.parts.legL.broken ? 1 : 0, this.parts.spin.broken ? 1 : 0, this.t > this.T - 0.1 && this.shapes.length ? 1 + Math.floor((this.t - this.T + 0.1) / 0.04) : 0].join(),
      fast: !['idle', 'corpse', 'recover'].includes(s) || (s === 'recover' && this.t < 0.3),
      jolt: G.hitstop > 0 && this.flash > 0 ? 1.5 : 0,
    });
    if (this.thread && s === 'reel') this.drawThread(ctx, J);
    if (this.check) drawCheckBar(ctx, this.check, { ...J.O, u: 150 }, 60);
  }
  // Taut, and a knot of light running back along it each time she pulls.
  drawThread(ctx, J) {
    const P = G.player, L = PixLayer.begin(ctx), h = J.l0[2], q = this.thread.k, k = (this.t / 0.42) % 1;
    const a = [scrX(h.x, h.y) * ART_S, scrY(h.x, h.y, h.u) * ART_S], b = [scrX(P.x, P.y) * ART_S, scrY(P.x, P.y, (P.z || 0) + 46) * ART_S], e = [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
    const worn = MATRON.moves.pull.hp - this.thread.hp, wob = Math.round(Math.sin(G.time * 50));
    L.line(a[0], a[1] + 1, e[0], e[1] + 1, packRGB(30, 16, 40, 220));
    L.line(a[0], a[1], e[0], e[1], packRGB(255, 250, 255), worn ? 7 - worn * 2 : 0);
    L.line(a[0], a[1] - 1, e[0], e[1] - 1 + wob, packRGB(214, 200, 226), 4);
    const m = [lerp(e[0], a[0], k), lerp(e[1], a[1], k)];
    L.oval(m[0], m[1], 2.4, 2, packRGB(255, 120, 170)); L.dot(Math.round(m[0]), Math.round(m[1]), packRGB(255, 255, 255));
    L.end();
  }
}

// the same choices as Ashfang
for (const f of ['go', 'once', 'target', 'lookAgain', 'choose']) Matron.prototype[f] = Ashfang.prototype[f];
// A net, turning over as it flies, that opens out as it comes down.
class SilkNet {
  constructor(o, c, t) { const J = o.rig.J; Object.assign(this, { owner: o, team: o.team, x: o.x, y: o.y, z: J ? J.O.u + 40 : 90, sx: o.x, sy: o.y, sz: J ? J.O.u + 40 : 90, c, t: 0, dur: t, dead: false, light: [60, 40, 56] }); }
  update(dt) {
    this.t += dt;
    const k = Math.min(1, this.t / this.dur);
    this.x = lerp(this.sx, this.c.x, k); this.y = lerp(this.sy, this.c.y, k); this.z = lerp(this.sz, 0, k) + Math.sin(Math.PI * k) * 150;
    if (k >= 1 || (this.owner.isBoss && (this.owner.down || this.owner.staged))) this.dead = true;
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), k = Math.min(1, this.t / this.dur), r = this.c.r * (0.2 + 0.8 * k * k), X = scrX(this.x, this.y) * ART_S, Y = scrY(this.x, this.y, this.z) * ART_S, spin = this.t * 5, N = 10, al = this.team === 'ally';
    const at = (i, f) => [X + Math.cos(spin + i / N * TAU) * r * f * ART_S, Y + Math.sin(spin + i / N * TAU) * r * f * TILT * ART_S + (1 - f) * -6], line = al ? packRGB(168, 140, 255) : packRGB(240, 232, 246), dark = al ? packRGB(36, 16, 122) : packRGB(70, 54, 84), hot = packRGB(255, 255, 255);
    for (const [dy, col] of [[1, dark], [0, line]]) for (let i = 0; i < N; i++) {
      L.line(X, Y - 6 + dy, ...at(i, 1).map((v, j) => v + j * dy), col);
      for (const f of [0.36, 0.68, 1]) { const a = at(i, f), b = at(i + 1, f); L.line(a[0], a[1] + dy, b[0], b[1] + dy, col); }
    }
    for (let i = 0; i < N; i++) { const a = at(i, 1); L.oval(a[0], a[1], 1.6, 1.4, hot); }
    L.end();
  }
}

// A gob of her venom, wound in a few turns of silk, thrown high. Its mark is on the floor the whole time it is
// up, and never moves. patch: the web it leaves (none once her spinnerets are broken, or in her last act).
// Stopping her stops it.
class VenomGlob {
  constructor(o, c, fly, patch) {
    const J = o.rig.J, h = o.head, z = J ? J.O.u + 14 : 70;
    Object.assign(this, { owner: o, team: o.team, x: h.x, y: h.y, z, sx: h.x, sy: h.y, sz: z, c, t: 0, dur: fly, patch, dead: false, light: [255, 70, 140] });
  }
  update(dt) {
    const o = this.owner;
    if (o.down || o.staged || o.dead || o.hp <= 0 || o.state === 'jar') { this.dead = true; return; }
    this.t += dt;
    const k = Math.min(1, this.t / this.dur);
    this.x = lerp(this.sx, this.c.x, k); this.y = lerp(this.sy, this.c.y, k); this.z = lerp(this.sz, 0, k) + Math.sin(Math.PI * k) * 170;
    if (Math.random() < dt * 22) FX.bit(this.x, this.y, { z: this.z, vx: rand(-20, 20), vy: rand(-20, 20), vz: rand(-60, 10), grav: 300, life: 0.4, cols: MAT_COLS.gore });
    if (k < 1) return;
    this.dead = true;
    const c = this.c;
    o.hitAll([c], MATRON.moves.venom.dmg, { shove: 140, down: false });
    FX.ring(c.x, c.y, 10, c.r, MAT_COLS.edge, 0.3, 7);
    FX.bitBurst(c.x, c.y, 6, 18, { speed: 280, up: 220, life: 0.6, cols: MAT_COLS.gore });
    FX.bitBurst(c.x, c.y, 6, 6, { speed: 160, up: 140, cols: SILK_BITS });
    FX.dust(c.x, c.y, 5, null, { speed: 140, size: 8, life: 0.4 });
    Sfx.play('matAcid'); Sfx.play('matWeb', 0); Cam.shake(4, 0.12);
    if (this.patch) Web.patch(c.x, c.y, this.patch);
  }
  drawMark(ctx) { Shape.draw(ctx, this.c, this.t / this.dur); }
  // round and wet, a highlight on top, and pale silk wound over it, turning as it flies
  draw(ctx) {
    const L = PixLayer.begin(ctx), X = Math.round(scrX(this.x, this.y) * ART_S), Y = Math.round(scrY(this.x, this.y, this.z) * ART_S), spin = Math.floor(this.t * 14) % 4;
    const out = packRGB(48, 6, 28), deep = packRGB(150, 20, 78), mid = packRGB(255, 92, 150), hi = packRGB(255, 212, 228), silk = packRGB(236, 226, 240), shade = packRGB(122, 104, 140);
    // a thin trail of it behind
    const k = Math.min(1, this.t / this.dur), back = Math.max(0, k - 0.05), bx = lerp(this.sx, this.c.x, back), by = lerp(this.sy, this.c.y, back), bz = lerp(this.sz, 0, back) + Math.sin(Math.PI * back) * 170;
    L.line(X, Y, Math.round(scrX(bx, by) * ART_S), Math.round(scrY(bx, by, bz) * ART_S), deep);
    L.oval(X, Y, 6.2, 5.6, out); L.oval(X, Y, 5.2, 4.6, deep); L.oval(X - 1, Y - 1, 3.4, 3, mid);
    L.dot(X - 2, Y - 3, hi); L.dot(X - 3, Y - 2, hi); L.dot(X - 2, Y - 2, hi);
    for (let i = 0; i < 2; i++) { const q = (spin + i * 2) % 4 - 1.5; L.line(X - 5, Y + Math.round(q * 1.4), X + 5, Y - Math.round(q * 1.4), i ? shade : silk); }
    L.end();
  }
}

// ---------------------------------------------------------------- her shadow

// She holds things still, and then hits them. r, hold, fly: her net
const MS = { r: 130, hold: 1.8, fly: 0.5 };
// Something has walked into his web: she comes up out of the dark beside it, already striking.
function matronCome(w, e) {
  if (w.sig || w.sigNext || e.dead || !SIG_FREE.includes(w.state)) return false;
  w.move = null; w.z = 0;
  if (dist(w, e) - e.r > 170 || Nav.way(w, e)) sigWarp(w, e, e.r + 120);
  w.forced = e; w.forcedT = 3;
  w.startWindup(e, 'stabs'); w.t = w.windDur() * 0.5;
  shadeRing(w.x, w.y, w.r * 1.4, 7, 20);
  return true;
}

Object.assign(KITS.matron, {
  body: 'arach', boss: true,
  def: { hp: 820, r: 44, s: 2.5, speed: 215, dmg: 23, xp: 0, soul: 0, armor: true, heavy: true },
  roam: { near: 110, far: 190, circle: 0.6, back: 0.6, face: true }, turn: 5, turnAim: 9, acc: 9, spawnT: 1, flairT: 1.8,
  gore: ['#ffe4ee', '#ff5c96', '#701038'], hue: ['#ff8cb8', '#fff4f8', '#3a0c24'],
  voice: { tell: 'matGlint', attack: 'matHiss', yelp: 'screech', die: 'matSigh' },
  step() { if (Math.random() < 0.5) Sfx.play('matStep'); },
  init(m) { Object.assign(m.m, { lit: 1, full: 1 }); },
  tick(m, dt) { m.m.lit = Math.round(m.glow = chase(m.glow || 1, ['windup', 'strike'].includes(m.state) ? 4 : 1, 7, dt)); },
  onFlair: () => Sfx.play('matHiss'),
  moves: {
    // three stabs, each going in where its target is by then
    stabs: {
      range: [0, 230], wind: 0.7, lock: 0.6, dur: 1.5, rec: 0.7, weight: 3, hits: [0.08, 0.42, 0.8],
      spot(m, n) { const d = clamp(m.aimD || 150, 90, 190), s = [20, -20, 0][n], p = m.ahead(d); return Shape.circle(p.x - Math.sin(m.lungeAng) * s, p.y + Math.cos(m.lungeAng) * s, [52, 52, 84][n]); },
      start(m) { m.n = 0; },
      shape(m) { return this.spot(m, 0); },
      go(m) { m.n = 0; },
      run(m, k, dt, tg) {
        const n = m.n, h = this.hits;
        if (n > 2) return;
        if (n && k > h[n - 1] + 0.05 && k < h[n] - 0.1 && tg) { m.lungeAng = turnToward(m.lungeAng, angTo(m, tg), 6 * dt); m.aimD = dist(m, tg); if (dist(m, tg) - tg.r > 110) m.go(260, dt); }
        if (k < h[n]) return;
        const s = this.spot(m, n), big = n === 2;
        m.hits.clear(); m.n++;
        m.strike(s, big ? 0.9 : 0.5, { kb: big ? 260 : 60, stagger: big ? 4 : 2, tier: big ? 3 : 2 });
        Sfx.play('matStab', big ? 1 : 0); Cam.shake(big ? 6 : 2, 0.2);
        for (const q of big ? [-28, 28] : [0]) { const x = s.x - Math.sin(m.lungeAng) * q, y = s.y + Math.cos(m.lungeAng) * q; FX.crack(x, y, big ? 56 : 44, 1); FX.bitBurst(x, y, 4, 8, { speed: 220, up: 260, cols: m.gore }); }
      },
      pose(m, st, t, x) {
        const d = clamp(m.aimD || 150, 90, 190) * ART_S, q = x.lock ? Math.sin(x.now * 60) : 0, up = s => [30, s * 34, 62 + q], hit = (s, f, side) => [d - f, s * side, -34];
        if (st === 'windup') return { tip: 0.26, roll: 0.18, fwd: -6, jaw: 0.4 + x.k * 0.6, palp: 1, a: 1, abd: -0.2, hold: x.k < 0.25 ? { 0: [60, 24, 6], 4: [60, -24, -2] } : { 0: up(1), 4: [62, -22, -10] }, k: 1.4 };
        if (st === 'strike') {
          const h = m.move.hits;
          return keyPose(x.k, [
            [0, { tip: -0.2, roll: -0.12, fwd: 14, crouch: 7, jaw: 0.6, a: 1, abd: 0.3, hold: { 0: hit(1, 14, 10), 4: up(-1) }, k: 4.6 }],
            [h[0] + 0.1, { tip: 0.22, roll: -0.2, fwd: -2, jaw: 0.8, palp: 1, a: 1, hold: { 4: up(-1), 0: [62, 22, -10] }, k: 1.7 }],
            [h[1] - 0.05, { tip: -0.2, roll: 0.12, fwd: 14, crouch: 7, jaw: 0.5, a: 1, abd: 0.3, hold: { 4: hit(-1, 14, 10) }, k: 4.6 }],
            [h[1] + 0.1, { tip: 0.5, fwd: -11, crouch: -4, jaw: 1, palp: 1, a: 1, abd: -0.25, hold: { 0: up(1), 4: up(-1) }, k: 1.5 }],
            [h[2] - 0.05, { tip: -0.3, fwd: 16, crouch: 9, jaw: 0.6, a: 1, abd: 0.4, hold: { 0: hit(1, 16, 14), 4: hit(-1, 16, 14) }, k: 4.8 }]]);
        }
        return t < 0.3 ? { tip: -0.16, fwd: 10, crouch: 6, jaw: 0.5, hold: { 0: hit(1, 10, 14), 4: hit(-1, 10, 14) }, k: 1.2 } : { crouch: 2, jaw: 0.3, palp: 0.5, k: 1.1 };
      },
    },
    bite: {
      range: [0, 190], wind: 0.6, lock: 0.62, dur: 0.3, rec: 0.7, weight: 2,
      shape: m => Shape.cone(m.x, m.y, m.lungeAng, 1.3, 195),
      run(m, k, dt) {
        m.go(280 * (1 - k), dt);
        if (k < 0.25 || m.did) return;
        m.did = true;
        m.strike(Shape.cone(m.sx, m.sy, m.lungeAng, 1.3, 195), 1.2, { kb: 260, stagger: 4, tier: 3 });
        const p = m.ahead(110); FX.bite(p.x, p.y, 44, 50, '#b0a0ff'); FX.bitBurst(p.x, p.y, 28, 10, { speed: 220, up: 150, cols: m.gore }); Sfx.play('matBite');
      },
      pose(m, st, t, x) {
        if (st === 'windup') return { tip: 0.5 * Math.min(1, x.k * 2), fwd: -12 * x.k, crouch: -2, jaw: Math.min(1, x.k * 2), palp: 1, a: 1, abd: -0.3, hold: { 0: [34, 24, 62], 4: [34, -24, 62] }, k: 1.6 };
        if (st === 'strike') return { tip: -0.36, fwd: 22, crouch: 9, jaw: x.k < 0.25 ? 1 : 0, abd: 0.4, a: 1, hold: { 0: [70, 38, -24], 4: [70, -38, -24] }, k: 4.6 };
        return { tip: -0.1, fwd: 8 * (1 - x.k), crouch: 4, jaw: 0.2 + Math.abs(Math.sin(x.now * 12)) * 0.25, k: 1.2 };
      },
    },
    net: {
      range: [90, 460], wind: 0.8, lock: 0.66, dur: 0.7, rec: 0.7, weight: 2, cry: 'matGather',
      start(m) { m.m.d = 220; },
      aim(m) { if (!m.glint) m.m.d = clamp(m.aimD, 60, 460); },
      shape(m) { const p = { ...m.ahead(m.m.d || 220), r: 10 }; keepInRoom(p); return Shape.circle(p.x, p.y, MS.r); },
      go(m) { m.did = false; m.m.at = this.shape(m); G.projectiles.push(new SilkNet(m, m.m.at, MS.fly)); Sfx.play('matNet'); },
      run(m, k) {
        if (m.did || k < MS.fly / this.dur) return;
        m.did = true;
        const c = m.m.at;
        m.strike(c, 0.8, { kb: 40, stagger: 4, tier: 2, on: t => silkHold(m, t, MS.hold) });
        FX.ring(c.x, c.y, 24, c.r, '#8a6cff', 0.35, 8); FX.bitBurst(c.x, c.y, 8, 18, { speed: 260, up: 150, cols: m.gore });
        Sfx.play('matWeb', 2);
      },
      pose(m, st, t, x) {
        const n = x.now, w = Math.sin(n * 12) * 8;
        if (st === 'windup') return { tip: 0.34, fwd: -9, crouch: -1, jaw: 0.5, palp: 0.8, abd: 0.9 - x.k * 0.4, a: 0.8, hold: { 0: [42, 26 + w, 38 - w], 4: [42, -26 + w, 38 + w] }, k: 1.6 };
        if (st === 'strike') return x.k < 0.35 ? { tip: 0, fwd: 14, crouch: 5, jaw: 1, a: 1, hold: { 0: [80, 34, 20], 4: [80, -34, 20] }, k: 4.4 } : { crouch: 3, fwd: 3, jaw: 0.5, palp: 0.5, k: 1.2 };
        return { crouch: 1, jaw: 0.3, palp: 0.4, k: 1.1 };
      },
    },
  },
  pose(m, st, t, x) {
    const n = x.now, fe = m.rig.feet, own = ownPose(m, st, t, x), a = Math.sin(n * 2.7), b = Math.sin(n * 2.7 + 2), feel2 = { 0: [62, 20 + a * 5, -2 + Math.max(0, a) * 16], 4: [62, -20 + b * 5, -2 + Math.max(0, b) * 16] };
    if (own) return own;
    // she unfolds out of the floor
    if (st === 'spawn') { const q = smooth(clamp(t / 0.8, 0, 1)); return { crouch: 22 * (1 - q), abd: 0.4 * (1 - q), jaw: q, palp: q, hold: q < 0.5 ? { 0: [26, 14, -14], 4: [26, -14, -14] } : { 0: [44, 30, 40], 4: [44, -30, 40] }, k: t < 0.1 ? 6 : 2 }; }
    if (st === 'flair') return { tip: 0.44, fwd: -8, crouch: -3, jaw: 0.8 + Math.sin(n * 22) * 0.2, palp: 1, a: 1, abd: -0.25, hold: { 0: [50, 48 + Math.sin(n * 6) * 4, 56], 4: [50, -48 + Math.sin(n * 6) * 4, 56] }, k: 1.5 };
    return fe.on ? { crouch: 1.5 + fe.bob, tip: 0.04 + fe.bob * 0.03, abd: 0.04 + fe.bob * 0.05, abs: fe.sway * 0.1, palp: 0.3, jaw: 0.15, a: 0.3, hold: feel2, k: 1.3 }
      : { crouch: Math.sin(n * 1.5) * 1.2, tip: 0.05, abd: 0.06 + Math.sin(n * 1.5 + 0.8) * 0.06, abs: Math.sin(n * 0.8) * 0.09, palp: 0.3 + Math.sin(n * 5) * 0.2, jaw: 0.15, a: 0.3, hold: feel2, k: 0.9 };
  },
  deadStep(m, D) { m.m.dark = D.t > 0.6; },
});
