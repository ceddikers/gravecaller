'use strict';
// The Archmage viewer only (tools/mage/sheet.html): the film stage, the scripted hunter for filming the mechanics,
// and camera framing. The boss himself lives in js/boss/mage-*.js and is loaded with the game.

// ---------------------------------------------------------------- where he is looked at
// A plain floor of pale cold stone, a scholar's hall lit blue, so the colours can be judged where he'll stand.
const MG_HALL = {
  floor: ['#2a2a2e', '#343438', '#3e3e43', '#49494e', '#55555a', '#626267'], wall: ['#0f1117', '#191c25', '#252a35', '#333947', '#444b5b', '#585f72'],
  light: [170, 200, 255], rim: '#dbe8ff', empty: true, flame: ['#1a3a5a', '#4a90d0', '#d8f0ff'], shaft: '#d0e4ff', mist: '#262c3a',
  moss: ['#1a1c22', '#22252c', '#2c3038'], cloth: ['#0c0a10', '#1a1620', '#2a2430'], amb: [0.68, 0.74, 0.92],
};
const MgStage = {
  acc: 0, speed: 1, hold: 0, zoom: 2.2, fixed: 0, still: false, dir: 1, who: false, dx: 0, dy: 0, id: 'rest',
  paint() {
    const ox = Math.round(500 * ART_S), oy = Math.round(400 * TILT * ART_S), w = Math.ceil(2600 * ART_S), h = Math.ceil(2300 * TILT * ART_S), cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const g = cv.getContext('2d'), img = g.createImageData(w, h), px = new Uint32Array(img.data.buffer), S = MG_HALL.floor.map(PK);
    // long dressed flags in courses, each its own tone, with dark joints
    const SW = 52, SH = 22;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const r = Math.floor(y / (SH * 0.62 * 1.6)), sh = (r % 2) * SW / 2, k = Math.floor((x + sh) / SW), yo = y - Math.floor(r * SH * 0.62 * 1.6), xo = (x + sh) - k * SW;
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
    const room = { i: 1, W: 1600, H: 1500, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: { torches: [] }, things: [], cages: [], torches: [], art: MG_HALL, set: { K: this.paint(), props: [] } };
    Object.assign(G, { state: 'demon', sub: 'view', run: { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 }, enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, tokens: 0, hitstop: 0, slowT: 0, boss: null, cine: null, impact: null, toast: null, trial: null, exam: null, lab: { god: true }, time: 100, simTime: 100, room });
    Stage.reset(); FX.clear();
    this.mid = { x: 800, y: 760 };
    const p = (G.player = new Player()); p.place(this.mid.x, this.mid.y, 0); p.absent = true;
    this.D = new MgBody(this.mid.x, this.mid.y);
    G.enemies = [this.D];
    this.play(this.id);
  },
  play(id, dir = this.dir) {
    FX.clear(); G.hitstop = 0; this.acc = 0; this.hold = 0; this.dir = dir; this.still = false; this.id = id;
    const T = this.D; T.home = { x: this.mid.x, y: this.mid.y };
    T.play(id, dir * Math.PI / 4);
    this.beside(this.who);
    this.zoom = this.fixed || 2.2;
    const t = this.look(); Cam.snap(t.x, t.y, BASE_ZOOM * this.zoom); Cam.sa = Cam.st = 0;
  },
  beside(on) {
    this.who = on; G.player.absent = !on;
    const a = this.dir * Math.PI / 4, x = this.mid.x + (Math.cos(a) > 0.1 ? -1 : 1) * 130;
    if (on) G.player.place(x, this.mid.y + 30, a); else { G.player.x = this.mid.x; G.player.y = this.mid.y; }
  },
  look() { const T = this.D; return { x: scrX(T.x, 0), y: scrY(0, T.y, 100) }; },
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

// ---------------------------------------------------------------- the viewer: the hunter is driven, the camera sees the room
{
  const one = MgStage.one, look = MgStage.look;
  MgStage.one = function () {
    const A = this.D.act;
    if (!A.script) return one.call(this);
    for (const e of [G.player, this.D]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
    G.hitstop = 0; G.simTime += STEP;
    G.settings.sprint = false;
    this.D.update(STEP);
    const p = G.player, T = this.D, M = T.mech;
    if (!M) return;
    if (!M.placed) { M.placed = true; const s = mkR(T, A.start[0], A.start[1]); p.absent = false; p.place(s.x, s.y, 0); p.hp = p.maxHp; }
    const c = mkDrive(T, p, A.script, T.t);
    G.dragK = M.carry ? 0.55 : 1;
    if (M.frozen) { c.mx = 0; c.my = 0; c.light = c.dash = c.smash = false; }
    p.readInput({ mx: c.mx || 0, my: c.my || 0, aim: c.aim || { x: p.x + Math.cos(p.aim || 0), y: p.y + Math.sin(p.aim || 0) }, light: !!c.light, smash: !!c.smash, dash: !!c.dash });
    p.update(STEP);
    p.hp = p.maxHp;   // (no health in the viewer: a hit only shows)
    if (MECH_Q.has("dbg")) window.thWrites = [T.t.toFixed(2), G.enemies.includes(T), T.dead, T.alpha, T.act && T.act.name, Object.entries(T.rig.J).filter(([k, v]) => v && (Array.isArray(v) ? v.some(w => w && isNaN(w.x)) : isNaN(v.x))).map(e => e[0]).join("/"), JSON.stringify(T.sample(T.t % 99)).slice(0, 300), p.absent, Math.round(p.x), Math.round(p.y), p.rig && Math.round(p.rig.x), p.rig && Math.round(p.rig.y), Math.round(scrX(p.x, p.y)), Math.round(scrX(p.x, 0)), p.state, Math.round(T.x), Math.round(T.y)].join(",");
  };
  MgStage.look = function () {
    const A = this.D.act;
    if (!A.cam) return look.call(this);
    if (A.cam === 'pair') {
      // between him and the hunter, leaning to the room's middle, eased
      const T = this.D, p = G.player, tx = (T.x + p.x + this.mid.x) / 3, ty = (T.y + p.y + this.mid.y) / 3 + 10;
      const c = this.camP = this.camP && T.t > 0.05 ? { x: lerp(this.camP.x, tx, 0.04), y: lerp(this.camP.y, ty, 0.04) } : { x: this.mid.x, y: this.mid.y + 20 };
      return { x: scrX(c.x, 0), y: scrY(0, c.y, 0) };
    }
    return { x: scrX(this.mid.x + A.cam[0], 0), y: scrY(0, this.mid.y + A.cam[1], 0) };
  };
}


// a script is a list of steps: [from, to, what]. what: { go: [x, y] (from his home), slow: carrying, hit: 'light'|'smash',
// at: [x, y] or a function (where to aim and stand off from), dash: angle offset, stand: true }
function mkDrive(T, p, script, t) {
  const c = {};
  if (!script) return c;
  const s = script.find(q => t >= q[0] && t < q[1]);
  if (!s) return c;
  const w = typeof s[2] === 'function' ? s[2](T, p, t) : s[2];
  const goal = w.go ? (Array.isArray(w.go) ? mkR(T, w.go[0], w.go[1]) : w.go) : null;
  const aim = w.at ? (Array.isArray(w.at) ? mkR(T, w.at[0], w.at[1]) : w.at) : goal;
  if (goal) {
    const dx = goal.x - p.x, dy = goal.y - p.y, d = Math.hypot(dx, dy), stop = w.near || 10;
    if (d > stop) { c.mx = dx / d; c.my = dy / d; }
  }
  if (aim) c.aim = { x: aim.x, y: aim.y };
  // attacks: a press every so often, so the chain plays
  if (w.hit === 'light') { const k = Math.floor((t - s[0]) / (w.every || 0.32)), k0 = Math.floor((t - STEP - s[0]) / (w.every || 0.32)); if (k !== k0 || t - s[0] < STEP) c.light = true; }
  if (w.hit === 'smash' && t - s[0] < STEP * 1.5) c.smash = true;
  if (w.dash != null && t - s[0] < STEP * 1.5) { const a = (aim ? Math.atan2(aim.y - p.y, aim.x - p.x) : 0) + w.dash; c.mx = Math.cos(a); c.my = Math.sin(a); c.dash = true; }
  return c;
}


// ---- the viewer: a hunter stands far off (sheet.html?far=420) so every move's reach shows; the camera frames both
{
  const look = MgStage.look;
  MgStage.look = function () {
    const T = this.D;
    if (!this.far) return look.call(this);
    const a = this.dir * Math.PI / 4, x = this.mid.x + Math.cos(a) * this.far / 2, y = this.mid.y + Math.sin(a) * this.far / 2;
    return { x: scrX(x, 0), y: scrY(0, y, 60) };
  };
  const beside = MgStage.beside;
  MgStage.beside = function (on) {
    if (!this.far) return beside.call(this, on);
    this.who = true; G.player.absent = false;
    const a = this.dir * Math.PI / 4; G.player.place(this.mid.x + Math.cos(a) * this.far, this.mid.y + Math.sin(a) * this.far, a + Math.PI);
  };
}
