'use strict';
// The Demon Swordsman's body: what plays his movements (a concept, tools/ only). Each movement is a list of poses (keys)
// with one smooth curve through them, or a pose worked out every step (pose). Hands are in the chest's own frame, in
// art pixels (forward, to his right, up from the chest joint), shoulder offset included. Besides the rig's channels a
// key can set: f, s, spin (where he stands), grow (the back arms), hot (the cracks), mood.

const DM_ZERO = { f: 0, s: 0, spin: 0, grow: 0, hot: 0 };
// at rest: weight on his left leg, right hip dropped, chest turned a little away, head tipped, as if bored
const DM_IDLE = { stand: DM_STAND, crouch: 0.3, lean: 0.02, shift: -0.9, hips: 0.05, side: 0.04, twist: -0.08, hyaw: 0.06, head: -0.02, turn: 0.1, tilt: 0.08, shrug: 0,
  hR: { f: 5, s: 13.4, u: -25 }, hL: { f: 1, s: -12.4, u: -29 }, wy: 0.55, wp: -0.8, legs: null };
// form 2: up off the hip, square, all four blades out: the back pair raised high and wide, the front pair low
const DM_IDLE2 = { ...DM_IDLE, crouch: 1.4, shift: 0, hips: 0, side: 0, twist: 0, hyaw: 0, head: 0.06, turn: 0, tilt: 0, lean: 0.06,
  hR: { f: 8, s: 14, u: -20 }, hL: { f: 7, s: -14, u: -20 }, wy: 0.75, wp: -0.55, vy: -0.75, vp: -0.55,
  bR: { f: -5, s: 25, u: 12 }, bL: { f: -5, s: -25, u: 12 }, xy: 1.05, xp: 0.6, yy: -1.05, yp: 0.6, grow: 1 };
// form 3: still, chin up, arms spread a little, every blade pointed at the floor: he doesn't need to guard any more
const DM_IDLE3 = { ...DM_IDLE2, crouch: 0.4, head: 0.14, lean: -0.04,
  hR: { f: 6, s: 17, u: -22 }, hL: { f: 6, s: -17, u: -22 }, wy: 0.6, wp: -1.2, vy: -0.6, vp: -1.2,
  bR: { f: -7, s: 22, u: 2 }, bL: { f: -7, s: -22, u: 2 }, xy: 1.3, xp: -0.9, yy: -1.3, yp: -0.9 };

// breathing: slow and shallow, the shoulders lifting a pixel; his weight drifts
function dmBreathe(P, t, k = 1) {
  const b = Math.sin(t * 1.05), w = Math.sin(t * 0.43) * 0.6 + Math.sin(t * 0.91 + 1) * 0.4;
  P.shrug = (P.shrug || 0) + b * 0.6 * k; P.crouch += -b * 0.15 * k; P.lean += b * 0.008 * k;
  P.shift += w * 0.3 * k; P.side -= w * 0.01 * k;
  P.hR = { ...P.hR, u: P.hR.u + b * 0.35 * k }; P.hL = { ...P.hL, u: P.hL.u + b * 0.3 * k };
  return P;
}
// an unhurried walk: long strides, arms hanging, the sword's point a hand above the floor behind each step
function dmWalk(T) {
  const R = T.rig, c = Math.cos(T.dir), n = Math.sin(T.dir), F = R.feet.ft, fw = i => ((F[i].x - R.x) * c + (F[i].y - R.y) * n) / AU;
  const raw = (fw(0) - fw(1)) / 24, was = T.swRaw === undefined ? raw : T.swRaw; T.swRaw = raw;
  const sw = clamp(raw + (raw - was) / STEP * 0.12, -1, 1), bt = R.feet.beat(0.05), base = T.act.form >= 2 ? DM_IDLE2 : DM_IDLE;
  return dmBreathe({ ...base, crouch: base.crouch + 0.4 + Math.abs(sw) * 0.4, lean: 0.04, head: 0.02, shift: bt.over * 1, hips: bt.over * 0.05, side: -bt.over * 0.02, tilt: 0,
    hyaw: sw * 0.13, twist: -sw * 0.1, turn: 0,
    hR: { ...base.hR, f: base.hR.f - sw * 3 }, hL: { ...base.hL, f: base.hL.f + sw * 6, u: base.hL.u + Math.abs(sw) },
    grow: base.grow || 0 }, T.clock, 0.5);
}

const DM_ACTS = {
  rest: {
    form: 1, name: 'At rest', line: 'Bored. He tips his head, rolls his shoulder, and flicks the blood off his blade.', loop: 8.6, breathe: 1,
    keys: [
      { t: 0, p: { ...DM_IDLE } },
      // he looks off to one side, as if something more interesting were there
      { t: 1.2, p: { turn: 0.5, tilt: 0.02, head: 0.04 } },
      { t: 2.6, p: { turn: 0.45 } },
      { t: 3.1, p: { turn: 0.05, tilt: 0.12 } },
      // rolls his right shoulder back, the sword's point lifting off the floor with it
      { t: 3.7, p: { shrug: 1.2, twist: -0.18, hR: { f: 3, s: 14, u: -22 }, wp: -0.6 } },
      { t: 4.2, p: { shrug: -0.2, twist: -0.06 } },
      // the flick: the wrist turns the blade out and snaps it down, once
      { t: 5.2, p: { hR: { f: 9, s: 16, u: -14 }, wy: 0.9, wp: -0.35, twist: -0.12, turn: 0.2 } },
      { t: 5.36, p: { hR: { f: 6, s: 17, u: -24 }, wy: 0.75, wp: -0.95, twist: 0.04 } },
      { t: 6.0, p: { hR: { f: 5, s: 14.4, u: -25 }, wy: 0.55, wp: -0.8, twist: -0.06 } },
      // weight onto the other hip, by a step, then back
      { t: 7.2, p: { shift: 0.7, hips: -0.04, side: -0.03, tilt: -0.06, turn: -0.1 } },
      { t: 8.6, p: { ...DM_IDLE } },
    ],
  },
  walk: { form: 1, name: 'Walk', line: 'Unhurried. The point of the sword trails a hand above the floor.', loop: 4.4, go: 40, pose: T => dmWalk(T) },
  arms: {
    form: 2, name: 'Second pair', line: 'The two arms out of his back reach out, open their hands round their swords, and settle high.', dur: 4.2, breathe: 0.6,
    keys: [
      { t: 0, p: { ...DM_IDLE2, grow: 0, bR: { f: -8, s: 10, u: 4 }, bL: { f: -8, s: -10, u: 4 }, xy: 2.6, xp: -0.6, yy: -2.6, yp: -0.6, hot: 0.8 } },
      { t: 0.5, p: { grow: 0.15, shrug: 1.6, head: -0.1, crouch: 2.6 } },
      { t: 1.6, p: { grow: 1, shrug: 0.4, head: 0.1, crouch: 1, bR: { f: -4, s: 30, u: 20 }, bL: { f: -4, s: -30, u: 20 }, xy: 1.4, xp: 0.9, yy: -1.4, yp: 0.9 } },
      { t: 2.6, p: { ...DM_IDLE2, hot: 0.4 } },
      { t: 4.2, p: { ...DM_IDLE2, hot: 0 } },
    ],
  },
  rest2: { form: 2, name: 'At rest (four swords)', line: 'Square and low, all four blades out, the back pair high.', loop: 6, breathe: 1, keys: [{ t: 0, p: { ...DM_IDLE2 } }, { t: 3, p: { bR: { f: -5, s: 26, u: 14 }, bL: { f: -5, s: -24, u: 11 }, turn: 0.12 } }, { t: 6, p: { ...DM_IDLE2 } }] },
  walk2: { form: 2, name: 'Walk (four swords)', line: 'The same easy walk, with the back pair held high.', loop: 4.4, go: 40, pose: T => dmWalk(T) },
  rest3: { form: 3, name: 'At rest (the domain)', line: 'Chin up, every blade pointed down. He has stopped guarding.', loop: 6, breathe: 0.5, keys: [{ t: 0, p: { ...DM_IDLE3 } }, { t: 3, p: { head: 0.18, tilt: 0.06 } }, { t: 6, p: { ...DM_IDLE3 } }] },
};

function dmFulls(A) {
  if (!A.full) { let full = { ...DM_POSE, ...DM_ZERO }; A.full = A.keys.map(k => (full = { ...full, ...k.p })); }
  return A.full;
}

class DmBody {
  constructor(x, y) {
    this.art = KITS.demon; this.acts = DM_ACTS;
    this.rig = this.art.rig(x, y, 0.8);
    if (typeof twFootLimit === 'function') twFootLimit(this.rig.feet);
    Object.assign(this, { hp: 1e9, maxHp: 1e9, spr: {}, x, y, z: 0, ang: 0, r: 24, isBoss: true, team: 'foe', state: 'intro', type: 'demon', home: { x, y }, vx: 0, vy: 0, dir: 0, clock: 0, alpha: 1 });
    this.kit = { lamp: () => ({ r: 230, col: [200, 214, 255], a: 0.26 }) };
    this.look = {}; this.form = 1;
    this.play('rest', 0.8);
  }
  start(id, dir) { const A = this.acts[id]; Object.assign(this, { id, act: A, dir, ang: dir, t: 0 }); this.base = { x: this.x, y: this.y }; }
  play(id, dir = this.dir) {
    const A = this.acts[id], R = this.rig, back = A.go ? 120 : 0;
    this.x = this.home.x - Math.cos(dir) * back; this.y = this.home.y - Math.sin(dir) * back;
    Object.assign(this, { clock: 0, speed: 0, z: 0, spr: {} });
    this.start(id, dir);
    R.reset(this.x, this.y, dir); R.time = 0;
    for (let i = 0; i < 240; i++) { const P = A.pose ? A.pose(this) : this.sample(0); R.t = R.pose(this.strip(P)); R.update(STEP); }
    R.spr = undefined; this.px = this.x; this.py = this.y; this.pz = 0;
  }
  get done() { return this.t >= (this.act.loop || this.act.dur); }
  point(f, s) { const c = Math.cos(this.dir), n = Math.sin(this.dir), o = this.base; return { x: o.x + (f * c - s * n) * AU, y: o.y + (f * n + s * c) * AU }; }
  sample(t) {
    let K = this.act.keys, F = dmFulls(this.act);
    if (K.length < 2) { K = [K[0], { ...K[0], t: (K[0].t || 0) + 1 }]; F = [F[0], F[0]]; }
    let i = 0;
    while (i < K.length - 2 && t >= K[i + 1].t) i++;
    const a = F[i], b = F[i + 1], gap = K[i + 1].t - K[i].t, q = clamp((t - K[i].t) / gap, 0, 1), z = F[i - 1], c = F[i + 2], P = {};
    for (const n in b) {
      if (n === 'k') continue;
      if (typeof b[n] === 'number' || (b[n] && b[n].f !== undefined)) P[n] = esCurve(z && z[n], a[n], b[n], c && c[n], z ? K[i].t - K[i - 1].t : 1, gap, c ? K[i + 2].t - K[i + 1].t : 1, q);
    }
    P.stand = (q > 0 ? b : a).stand; P.legs = q > 0 ? b.legs : a.legs; P.k = 4;
    return P;
  }
  strip(P) { const o = { ...P }; for (const k in DM_ZERO) delete o[k]; delete o.mood; return o; }
  // loose, not stiff: the body runs a little past each pose and settles
  loosen(P, dt) {
    const S = this.spr, go = (n, x, k, z) => { const q = S[n] || (S[n] = { x, v: 0 }), c = 2 * z * Math.sqrt(k); q.v += ((x - q.x) * k - q.v * c) * dt; q.x += q.v * dt; return q.x; };
    for (const [n, k] of [['lean', 70], ['twist', 60], ['side', 60], ['tilt', 60], ['head', 60], ['turn', 60], ['shrug', 80], ['hips', 70], ['hyaw', 60], ['shift', 80], ['crouch', 110]]) if (typeof P[n] === 'number') P[n] = go(n, P[n], k, 0.42);
    for (const k of ['hR', 'hL', 'bR', 'bL']) { const h = P[k]; if (h) P[k] = { f: go(k + 'f', h.f, 220, 0.75), s: go(k + 's', h.s, 220, 0.75), u: go(k + 'u', h.u, 220, 0.75) }; }
  }
  update(dt) {
    const A = this.act, R = this.rig;
    this.t += dt; this.clock += dt;
    let P;
    if (A.pose) {
      if (A.go) { this.speed = chase(this.speed || 0, A.go, 5, dt); this.x += Math.cos(this.dir) * this.speed * dt; this.y += Math.sin(this.dir) * this.speed * dt; }
      P = A.pose(this); this.ang = this.dir;
    } else {
      const t = A.loop ? this.t % A.loop : Math.min(this.t, A.dur);
      P = this.sample(t);
      if (A.breathe) dmBreathe(P, this.clock, A.breathe);
      const at = this.point(P.f || 0, P.s || 0); this.x = at.x; this.y = at.y; this.ang = this.dir + (P.spin || 0);
    }
    this.loosen(P, dt);
    this.m = { form: this.formOver || A.form || 1, grow: P.grow, hot: P.hot || 0, mood: this.moodOver || P.mood };
    R.vx = A.pose ? Math.cos(this.dir) * (this.speed || 0) : 0; R.vy = A.pose ? Math.sin(this.dir) * (this.speed || 0) : 0;
    R.x = this.x; R.y = this.y; R.z = 0; R.ang = this.ang; R.t = R.pose(this.strip(P));
    R.update(dt);
  }
  takeHit(dmg, src) { const a = Math.atan2(this.y - (src ? src.y : this.y), this.x - (src ? src.x : this.x)); this.rig.flinch(a, 50); return true; }
  drawGround() {}
  draw(g, o = {}) {
    const li = this.lit || {}, m = this.m || {};
    pixMon(g, o.J || this.rig.J, 'A', this.art, { rig: this.rig, yaw: this.ang, ...li, ...o, m: { ...m }, alpha: this.alpha, cue: [this.id, m.form, m.mood, o.cue || ''].join(), fast: true });
  }
}

// ---------------------------------------------------------------- where he is looked at
// A plain floor of cold slate under moonlight, so the colours can be judged where he'll stand. The Moon Hall itself
// (pillars, pews, the stair, the broken window) isn't built yet.
const DM_HALL = {
  floor: ['#1e2028', '#262934', '#2f3340', '#393e4d', '#444a5a', '#505768'], wall: ['#101118', '#1a1c26', '#262a36', '#343948', '#454b5c', '#596074'],
  light: [190, 206, 255], rim: '#dfe6ff', empty: true, flame: ['#4a1a2a', '#c04050', '#ffd0c0'], shaft: '#d8e0ff', mist: '#2a2c3c',
  moss: ['#1a1c22', '#22252c', '#2c3038'], cloth: ['#0c0a10', '#1a1620', '#2a2430'], amb: [0.7, 0.74, 0.9],
};
const DmStage = {
  acc: 0, speed: 1, hold: 0, zoom: 2.2, fixed: 0, still: false, dir: 1, who: false, dx: 0, dy: 0, id: 'rest', formOver: 0,
  paint() {
    const ox = Math.round(500 * ART_S), oy = Math.round(400 * TILT * ART_S), w = Math.ceil(2600 * ART_S), h = Math.ceil(2300 * TILT * ART_S), cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), img = g.createImageData(w, h), px = new Uint32Array(img.data.buffer), S = DM_HALL.floor.map(PK);
    // big square slabs, each its own tone, worn smooth, with dark joints
    const SZ = 34;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const r = Math.floor(y / (SZ * 0.62)), k = Math.floor(x / SZ), yo = y - Math.floor(r * SZ * 0.62), xo = x - k * SZ;
      let t = 2 + hash2(r, k, 7) * 1.5 + (hash2(x >> 1, y >> 1, 9) - 0.5) * 0.5;
      if (yo === 0 || xo === 0) t = 0.4; else if (yo === 1 || xo === 1) t += 0.7;
      px[y * w + x] = S[clamp(Math.floor(t), 0, 5)];
    }
    g.putImageData(img, 0, 0);
    return { c: cv, ox: -ox, oy: -oy, w, h };
  },
  enter() {
    Sfx.play = () => {}; Sfx.intensity = () => {}; FX.text = () => {};
    G.save = newSave(); G.settings = { ...G.settings, style: 'A', blur: false };
    const room = { i: 1, W: 1600, H: 1500, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: { torches: [] }, things: [], cages: [], torches: [], art: DM_HALL, set: { K: this.paint(), props: [] } };
    Object.assign(G, { state: 'demon', sub: 'view', run: { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 }, enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, tokens: 0, hitstop: 0, slowT: 0, boss: null, cine: null, impact: null, toast: null, trial: null, exam: null, lab: { god: true }, time: 100, simTime: 100, room });
    Stage.reset(); FX.clear();
    this.mid = { x: 800, y: 760 };
    const p = (G.player = new Player()); p.place(this.mid.x, this.mid.y, 0); p.absent = true;
    this.D = new DmBody(this.mid.x, this.mid.y);
    G.enemies = [this.D];
    this.play(this.id);
  },
  play(id, dir = this.dir) {
    FX.clear(); G.hitstop = 0; this.acc = 0; this.hold = 0; this.dir = dir; this.still = false; this.id = id;
    const T = this.D; T.home = { x: this.mid.x, y: this.mid.y }; T.formOver = this.formOver || 0;
    T.play(id, dir * Math.PI / 4);
    this.beside(this.who);
    this.zoom = this.fixed || 2.2;
    const t = this.look(); Cam.snap(t.x, t.y, BASE_ZOOM * this.zoom); Cam.sa = Cam.st = 0;
  },
  beside(on) {
    this.who = on; G.player.absent = !on;
    const a = this.dir * Math.PI / 4, x = this.mid.x + (Math.cos(a) > 0.1 ? -1 : 1) * 110;
    if (on) G.player.place(x, this.mid.y + 24, a); else { G.player.x = this.mid.x; G.player.y = this.mid.y; }
  },
  look() { const T = this.D; return { x: scrX(T.x, 0), y: scrY(0, T.y, 92) }; },
  one() {
    for (const e of [G.player, this.D]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
    G.hitstop = 0; G.simTime += STEP;
    this.D.update(STEP);
    if (!G.player.absent) { const p = G.player, a = this.dir * Math.PI / 4; p.readInput({ mx: 0, my: 0, aim: { x: p.x + Math.cos(a) * 300, y: p.y + Math.sin(a) * 300 } }); p.update(STEP); }
  },
  update(rdt) {
    const dt = this.still ? 0 : rdt * this.speed;
    G.time += dt; this.acc = Math.min(this.acc + dt, 0.06);
    while (this.acc >= STEP) { this.acc -= STEP; this.one(); }
    FX.update(dt);
    const T = this.D;
    if (T.done && !this.still) { if (T.act.loop && !T.act.go) T.t -= T.act.loop; else if ((this.hold += dt) > 0.6) this.play(this.id); }
    const t = this.look(); Cam.update(rdt, t.x + this.dx / Cam.zoom, t.y + this.dy / Cam.zoom, BASE_ZOOM * this.zoom, null);
  },
  draw() {
    sprFrame(2);
    if (G.player.absent) { G.player.x = this.mid.x; G.player.y = this.mid.y - 400; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
    const a = clamp(this.acc / STEP, 0, 1); interpOn([this.D], a); drawWorld(a); interpOff([this.D]);
  },
};
