'use strict';
// The viewer's stage for the Ronin General (tools only): one court, him in the middle, the camera on him.
// ---------------------------------------------------------------- where he is looked at
// The courtyard's floor for now (its walls, screens and scroll come next): pale raked gravel under cool light, so black
// ink reads on it.
// Overcast and flat: no light pools, shafts or edge mist (ronin-court.js paints it as it looks)
const RN_HALL = {
  floor: ['#22232a', '#2a2c34', '#33363f', '#3d404b', '#484c58', '#545966'], wall: ['#101118', '#1a1c26', '#262a36', '#343948', '#454b5c', '#596074'],
  light: [214, 210, 236], rim: '#ece8f4', empty: true, flame: ['#4a1a12', '#c05030', '#ffd8c0'], shaft: '#000000', mist: '#000000',
  moss: ['#1a1c22', '#22252c', '#2c3038'], cloth: ['#0c0a10', '#1a1620', '#2a2430'], amb: [0.93, 0.93, 0.96], overcast: true, lens: { bloom: 0.15, vig: 0.35, sat: 1 },
};
const RnStage = {
  acc: 0, speed: 1, hold: 0, zoom: 2.2, fixed: 0, still: false, dir: 1, who: false, dx: 0, dy: 0, id: 'rest', formOver: 0,
  paint() { return RnCourt.paint(); },
  enter() {
    Sfx.play = () => {}; Sfx.intensity = () => {}; FX.text = () => {};
    // the courtyard is lit flat: no pools of light (the hunter's own glow included), no shafts, no mist or motes
    if (!Light.rn) { const b = Light.build; Light.build = function (r) { b.call(this, r); if (r.art.overcast) this.list = []; }; Light.rn = 1; }
    if (!window.rnAir) { const air = drawAir, mo = drawMotes; window.rnAir = 1; drawAir = (g, r) => (r.art.overcast ? 0 : air(g, r)); drawMotes = (g, r) => (r.art.overcast ? 0 : mo(g, r)); }
    G.save = newSave(); G.settings = { ...G.settings, style: 'A', blur: false };
    const room = { i: 1, W: 1600, H: 1500, def: { waves: [] }, wave: 0, cleared: true, portal: null, arena: { torches: [] }, things: [], cages: [], torches: [], art: RN_HALL, set: { K: this.paint(), props: [] } };
    Object.assign(G, { state: 'ronin', sub: 'view', run: { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0 }, enemies: [], allies: [], projectiles: [], hazards: [], souls: [], corpses: [], decoys: [], phantoms: [], pools: [], wheel: null, tokens: 0, hitstop: 0, slowT: 0, boss: null, cine: null, impact: null, toast: null, trial: null, exam: null, lab: { god: true }, time: 100, simTime: 100, room });
    Stage.reset(); FX.clear();
    this.mid = { x: 800, y: 760 };
    const p = (G.player = new Player()); p.place(this.mid.x, this.mid.y, 0); p.absent = true;
    this.D = new RnBody(this.mid.x, this.mid.y);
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
    const a = this.dir * Math.PI / 4, x = this.mid.x + (Math.cos(a) > 0.1 ? -1 : 1) * 120;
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
    // (filming: the camera holds still where the move began)
    if (this.lock) { Cam.snap(this.lock.x + this.dx / Cam.zoom, this.lock.y + this.dy / Cam.zoom, BASE_ZOOM * this.zoom); Cam.sa = Cam.st = 0; return; }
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
