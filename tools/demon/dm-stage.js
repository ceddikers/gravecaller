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
