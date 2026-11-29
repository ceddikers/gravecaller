'use strict';
// Game flow: hub, gate rooms, boss fight, Arise, results.
//
// The world runs on a fixed 1/120 s step. Rendering happens once per display frame and draws
// positions interpolated between the last two steps, so motion is smooth at any refresh rate.
// Effects, the camera and menus run in real time; hit-stop freezes only the world.

let canvas, ctx;
const view = { s: 1, ox: 0, oy: 0 };
let simAcc = 0;

function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  Input.init(canvas);
  window.addEventListener('resize', resize);
  resize();
  G.save = loadSave();
  G.settings = loadSettings();
  Title.enter();
  if (/[?&]run\b/.test(location.search)) startRun();
  if (/[?&]lab\b/.test(location.search)) { G.lab = { god: true }; startRun(); enterRoom(ROOMS.length - 1); }
  // ?step: drive the loop from a timer, for automated checks in a hidden browser pane
  const stepMode = /[?&]step\b/.test(location.search);
  let last = performance.now();
  const loop = now => {
    const rdt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    frame(rdt);
  };
  if (stepMode) setInterval(() => loop(performance.now()), 16);
  else { const raf = now => { loop(now); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  Input.view.scale = s;
  Input.view.ox = (innerWidth - VW * s) / 2;
  Input.view.oy = (innerHeight - VH * s) / 2;
  setCursor(canvas);
  view.s = s * dpr; view.ox = Math.round(Input.view.ox * dpr); view.oy = Math.round(Input.view.oy * dpr);   // whole pixels, or every row of pixel art would be off by a fraction
}

// ------------------------------------------------------------------ frame and step

function simRunning() {
  return G.state === 'run' && G.sub !== 'status' && G.sub !== 'cine';
}

function frame(rdt) {
  G.time += rdt;
  frameUpdate(rdt);
  let steps = 0;
  if (simRunning()) {
    simAcc += rdt;
    while (simAcc >= STEP && steps < 8) { simStep(STEP); simAcc -= STEP; steps++; }
    if (steps >= 8) simAcc = 0;
  } else simAcc = 0;
  const alpha = clamp(simAcc / STEP, 0, 1);
  FX.update(G.state === 'bestiary' && Bestiary.slow ? rdt * 0.25 : rdt);
  if (G.state === 'run' && G.sub !== 'cine') updateCamera(rdt, alpha);
  render(alpha);
  if (steps > 0 || !simRunning()) Input.endFrame();
}

// Real-time things: menus, pause, the Arise prompt and cinematic, banners.
function frameUpdate(rdt) {
  if (G.toast) { G.toast.t -= rdt; if (G.toast.t <= 0) G.toast = null; }
  if (G.state === 'title') { Title.update(rdt); return; }
  if (G.state === 'bestiary') { Bestiary.update(rdt); return; }
  if (G.state === 'hub' && Input.pressed.Escape) { Title.enter(); return; }
  if (G.state !== 'run') return;
  Stage.update(rdt);
  G.fade = Math.max(0, G.fade - rdt * 2.5);
  G.lvlBanner -= rdt;
  if (G.impact) { G.impact.t -= rdt; G.impact.rim -= rdt; if (G.impact.rim <= 0) G.impact = null; }
  const pause = Input.pressed.KeyC || Input.pressed.Escape;
  if (G.sub === 'play' && pause) G.sub = 'status';
  else if (G.sub === 'status' && pause) G.sub = 'play';
  else if (G.sub === 'arisePrompt') {
    G.hold = Input.keys.KeyF ? G.hold + rdt : Math.max(0, G.hold - rdt * 2);
    if (G.hold >= 1) startCine();
  } else if (G.sub === 'cine') updateCine(rdt);
}

function simStep(dt) {
  for (const e of [G.player, ...G.enemies, ...G.allies, ...G.projectiles, ...G.corpses]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
  stepWorld(dt);
  if (G.sub === 'play') roomLogic(dt);
}

// Reads this step's controls and consumes the presses, so a second step in the same frame
// doesn't see them again.
function readCtrl() {
  const k = Input.keys, m = Input.mouse, pr = Input.pressed;
  const c = {
    mx: (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), my: (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0),
    aim: G.mouseWorld, light: m.lp, lightHeld: m.l, smash: m.rp,
    dash: !!pr.Space, q: !!pr.KeyQ, e: !!pr.KeyE, potion: !!pr.Digit1,
  };
  m.lp = m.rp = false;
  pr.Space = pr.KeyQ = pr.KeyE = pr.Digit1 = false;
  return c;
}

function stepWorld(dt) {
  const p = G.player;
  G.mouseWorld = Cam.toGround(Input.mouse.x, Input.mouse.y);
  p.readInput(G.sub === 'play' ? readCtrl() : { mx: 0, my: 0, aim: G.mouseWorld });
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  G.simTime += dt;
  G.slowT -= dt;
  const slow = G.slowT > 0;
  const edt = dt * (slow ? 0.25 : 1);
  p.update(dt * (slow ? 0.85 : 1));
  for (const e of G.enemies) e.update(edt);
  for (const a of G.allies) a.update(edt);
  for (const pr of G.projectiles) pr.update(dt);
  for (const c of G.corpses) c.update(edt);
  G.corpses = G.corpses.filter(c => !c.gone);
  if (G.room.pit) {
    for (const c of G.room.cages) c.update(edt);
    if (G.room.carcass) G.room.carcass.update(edt);
    for (const t of G.room.torches) t.lit = chase(t.lit, t.out ? 0 : 1, 5, dt);
  }

  for (const h of G.hazards) {
    h.life -= edt; h.tick -= edt;
    if (Math.random() < edt * 12) FX.smoke(h.x, h.y, '#ff6a20', { spread: h.r * 0.7, size: 12, life: 0.7 });
    if (h.tick <= 0 && !p.dead && p.z < 10 && Math.hypot(p.x - h.x, p.y - h.y) < h.r + p.r * 0.4) {
      h.tick = 0.5;
      p.takeHit(5, null, { hazard: true });
    }
  }

  // souls and the Command key
  if (G.sub === 'play' && !G.lockInput && !p.dead) {
    let near = null, nd = 90;
    for (const s of G.souls) { const d = dist(p, s); if (d < nd) { nd = d; near = s; } }
    for (const s of G.souls) { s.life -= dt; if (s !== near) s.hold = 0; }
    if (near) {
      near.hold = Input.keys.KeyF ? near.hold + dt : 0;
      if (near.hold >= 0.6) raiseSoul(near);
    } else if (Input.pressed.KeyF && p.cd.f <= 0 && G.allies.length) {
      Input.pressed.KeyF = false;
      let tg = null, td = 1e9;
      for (const e of G.enemies) {
        if (e.dead || e.state === 'corpse') continue;
        const d = dist(G.mouseWorld, e);
        if (d < td) { td = d; tg = e; }
      }
      if (tg) {
        p.cd.f = 8;
        for (const a of G.allies) a.command(tg, 2);
        p.gesture('point', 0.45, angTo(p, tg));
        Sfx.play('command');
        FX.ring(tg.x, tg.y, 140, 20, '#9a7bff', 0.4, 6);
        FX.ring(p.x, p.y, 10, 90, '#9a7bff', 0.3, 4);
      }
    }
  }

  G.enemies = G.enemies.filter(e => !e.dead);
  G.allies = G.allies.filter(a => !a.dead);
  G.projectiles = G.projectiles.filter(x => !x.dead);
  G.hazards = G.hazards.filter(h => h.life > 0);
  G.souls = G.souls.filter(s => s.life > 0);

  const b = G.boss;
  if (b) {
    if (b.z < 40 && !p.dead && b.state !== 'corpse') {
      const d = dist(p, b), min = b.r * 0.75 + p.r;
      if (d > 0 && d < min && p.state !== 'dash' && p.state !== 'rush') {
        p.x += (p.x - b.x) / d * (min - d); p.y += (p.y - b.y) / d * (min - d);
      }
    }
    if (!['intro', 'dying', 'corpse'].includes(b.state) && !p.dead) G.run.time += dt;
  }
}

function updateCamera(rdt, alpha) {
  const p = G.player, b = G.boss;
  const px = lerp(p.px === undefined ? p.x : p.px, p.x, alpha), py = lerp(p.py === undefined ? p.y : p.py, p.y, alpha);
  let tx, ty, z = BASE_ZOOM;
  const at = (x, y, up) => { tx = scrX(x, y); ty = scrY(x, y, up); };
  if (b && b.state === 'intro') { at(lerp(px, b.x, 0.75), lerp(py, b.y, 0.75), 70); z = BASE_ZOOM * 1.15; }
  else if (G.sub === 'arisePrompt') { at(lerp(px, b.x, 0.6), lerp(py, b.y, 0.6), 70); z = BASE_ZOOM * 1.15; }
  else {
    // lead the camera a little toward the cursor
    const m = G.mouseWorld;
    at(px, py, 45);
    tx += clamp((scrX(m.x, m.y) - scrX(px, py)) * 0.14, -42, 42);
    ty += clamp((scrY(m.x, m.y) - scrY(px, py)) * 0.14, -28, 28);
  }
  Cam.update(rdt, tx, ty, z, G.room);
}

// ------------------------------------------------------------------ run flow

function startRun() {
  G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false };
  G.player = new Player();
  G.state = 'run'; G.sub = 'play';
  G.results = null; G.toast = null; G.trans = null; G.cine = null; G.lvlBanner = 0;
  enterRoom(G.trial ? 1 : 0);
}

function enterRoom(i) {
  const def = G.trial ? G.trial.def : ROOMS[i];
  G.room = { i, W: def.W, H: def.H, def, wave: -1, cleared: false, portal: null, arena: def.boss ? buildPit(def.W, def.H) : buildArena(def.W, def.H, false) };
  G.enemies = []; G.allies = []; G.projectiles = []; G.hazards = []; G.souls = []; G.corpses = [];
  G.tokens = 0; G.boss = null; G.hitstop = 0; G.slowT = 0; G.lockInput = false; G.impact = null;
  FX.clear(); Stage.reset();
  const p = G.player;
  if (def.boss) { G.room.pit = true; setupPit(G.room); }
  // the hunter comes in at the near side of the room, the bottom of the screen
  if (def.boss) { const s = pitPoint(Math.PI / 2, 170); p.place(s.x, s.y, -Math.PI / 2); }
  else p.place(def.W / 2, def.H - 150, -Math.PI / 2);
  p.px = p.x; p.py = p.y;
  Cam.snap(scrX(p.x, p.y), scrY(p.x, p.y, 45));
  G.fade = 1;
  G.save.shadows.filter(s => s.deployed).forEach((s, k) => {
    const side = k % 2 ? 1 : -1;
    spawnWolf(s.type, p.x + side * (80 + Math.floor(k / 2) * 70), p.y + 30, 'ally', s.grade);
  });
  if (def.boss) {
    // he broke out of the far middle cage; the carcass lies below it
    const bent = G.room.cages[2], below = pitPoint(bent.ang, 210);
    G.room.carcass = new Carcass(below.x + 50, below.y + 20, 0.4);
    G.boss = new Ashfang(below.x - 20, below.y - 30);
    G.enemies.push(G.boss);
    G.lockInput = true;
    Object.assign(G.run, { time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false, counters: 0, parts: 0, cages: 0 });
    Sfx.intensity(true);
  } else {
    G.waveDelay = 0.9;
    Sfx.intensity(false);
  }
}

function nextWave() {
  const r = G.room, p = G.player;
  r.wave++;
  for (const [type, n] of r.def.waves[r.wave]) {
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      for (let tries = 0; tries < 30; tries++) {
        x = rand(80, r.W - 80); y = rand(80, r.H - 80);
        if (Math.hypot(x - p.x, y - p.y) > 380) break;
      }
      spawnWolf(type, x, y, 'foe');
    }
  }
}

function spawnWolf(type, x, y, team, grade) {
  const w = makeMob(type, x, y, team, grade || 0);
  (team === 'ally' ? G.allies : G.enemies).push(w);
  FX.ring(x, y, 10, 60 + w.r, team === 'ally' ? '#7a5cff' : '#ff4a3a', 0.5, 5);
  return w;
}

function dropSoul(type, x, y) {
  const def = SHADOW_DEFS[type];
  if (!G.save.ariseUnlocked || !def || type === 'ashfang' || G.state === 'bestiary') return;
  const owned = G.save.shadows.filter(s => s.type === type).length;
  const pending = G.souls.filter(s => s.type === type).length;
  if (owned + pending >= def.max || (!G.trial && Math.random() > mobDef(type).soul)) return;
  G.souls.push({ x, y, type, life: 14, hold: 0 });
}

function raiseSoul(soul) {
  G.player.gesture('raise', 0.6);
  soul.life = 0;
  const sh = { type: soul.type, grade: 0, deployed: false };
  G.save.shadows.push(sh);
  if (canDeploy(G.save, sh)) {
    sh.deployed = true;
    spawnWolf(soul.type, soul.x, soul.y, 'ally', 0);
  } else {
    G.toast = { text: SHADOW_DEFS[soul.type].name.toUpperCase() + ' STORED - NOT ENOUGH COMMAND POINTS TO DEPLOY', t: 4 };
  }
  writeSave();
  Sfx.play('soul');
  FX.ring(soul.x, soul.y, 10, 120, '#8a6cff', 0.6, 8);
  for (let i = 0; i < 24; i++) FX.smoke(soul.x, soul.y, '#7a5cff', { spread: 30, up: 320, life: 1, size: 12 });
  FX.text(soul.x, soul.y, 'ARISE', '#b49cff', 28, 80);
}

function gainXp(n) {
  if (!n || G.trial || G.state === 'bestiary') return;
  const s = G.save;
  s.xp += n; G.run.xp += n;
  let up = false;
  while (s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; s.points += 3; up = true; }
  if (up) {
    const p = G.player;
    p.recalc(); p.hp = p.maxHp; p.mp = p.maxMp;
    G.lvlBanner = 4.5;
    Sfx.play('levelup');
    FX.ring(p.x, p.y, 10, 240, '#5fd0ff', 0.8, 10);
    FX.burst(p.x, p.y, 30, '#5fd0ff', { speed: 300, up: 420, life: 1, size: 10 });
    FX.text(p.x, p.y, 'LEVEL UP', '#7fe0ff', 34, 140);
  }
  writeSave();
}

function onPlayerDeath() {
  G.sub = 'dead'; G.slowT = 1.2;
  Sfx.intensity(false);
}

function onBossDead() {
  const run = G.run, s = G.save;
  const dom = calcDominance(run);
  const earned = { nopot: run.potions === 0, fast: run.time < 150, parts: (run.parts || 0) >= 3, nohit: run.hits === 0, cages: (run.cages || 0) >= 3 };
  const newFeats = [];
  for (const f of FEATS) {
    if (earned[f.id] && !s.feats[f.id]) { s.feats[f.id] = true; s.points += FEAT_REWARD; newFeats.push(f); }
  }
  gainXp(300);
  s.clears++;
  if (s.bestTime === null || run.time < s.bestTime) s.bestTime = run.time;
  const owned = s.shadows.find(x => x.type === 'ashfang');
  const improved = !owned || dom.grade > owned.grade;
  G.results = { dom, newFeats, time: run.time, xp: run.xp, prev: owned ? owned.grade : -1, improved };
  writeSave();
  Sfx.intensity(false);
  G.sub = improved ? 'arisePrompt' : 'results';
  G.hold = 0; G.lockInput = true;
}

function startCine() {
  G.sub = 'cine';
  G.cine = { t: 0, did: {} };
  Sfx.play('arise');
}

function updateCine(rdt) {
  const c = G.cine, b = G.boss, s = G.save;
  c.t += rdt;
  Cam.update(rdt, scrX(b.x, b.y), scrY(b.x, b.y, 70), BASE_ZOOM * 1.25, G.room);
  b.ariseStep(c.t, rdt);
  if (c.t > 3.7 && !c.did.howl) {
    c.did.howl = true;
    Sfx.play('roar'); Sfx.play('howl'); Cam.shake(20, 0.6);
    FX.ring(b.x, b.y, 40, 700, '#8a6cff', 1, 14);
    FX.burst(b.x, b.y, 70, '#8a6cff', { speed: 700, life: 1.1, size: 14, up: 300 });
    // the shadow joins the roster and takes the Vanguard slot
    let sh = s.shadows.find(x => x.type === 'ashfang');
    if (sh) sh.grade = G.results.dom.grade;
    else { sh = { type: 'ashfang', grade: G.results.dom.grade, deployed: false }; s.shadows.push(sh); }
    s.ariseUnlocked = true;
    if (!sh.deployed) {
      if (!canDeploy(s, sh)) s.shadows.forEach(x => { x.deployed = false; });
      sh.deployed = true;
    }
    writeSave();
  }
  if (c.t > 5.2) G.sub = 'results';
}

// Boss lab (?lab): the boss room with the hunter unhurt, a move picker, acts and the move log.
function drawLab() {
  const b = G.boss;
  if (!b) return;
  const x = VW - 210, y = 120;
  slab(x - 10, y - 30, 210, 430);
  txt(`BOSS LAB   ACT ${b.act}   ${b.state}`, x, y - 10, 11, '#cfeaff', 'left', 700, 1);
  ['snap', 'pounce', 'pounce3', 'charge', 'charge5', 'lunge', 'call', 'call2'].forEach((m, i) => {
    if (btn(x + (i % 2) * 96, y + Math.floor(i / 2) * 32, 90, 26, m.toUpperCase(), { size: 10 }) && ['idle', 'recover'].includes(b.state)) { b.queue = []; b.startMove(m); }
  });
  [1, 2, 3].forEach((a, i) => { if (btn(x + i * 64, y + 136, 58, 26, 'ACT ' + a, { size: 10, active: b.act === a })) { b.act = a; b.setIdx = 0; b.queue = []; if (a === 3) { G.room.torches.forEach(t => { t.out = true; }); Stage.darken(0.82); } } });
  if (btn(x, y + 168, 186, 26, 'FEEDING CHECK', { size: 10 }) && b.act === 1) { b.queue = []; b.go('feedGo'); }
  if (btn(x, y + 200, 186, 26, G.lab.god ? 'UNHURT: ON' : 'UNHURT: OFF', { size: 10 })) G.lab.god = !G.lab.god;
  b.log.slice(-6).forEach((l, i) => txt(`${l.t.toFixed(1)}s  ${l.m}`, x, y + 252 + i * 18, 11, 'rgba(200,225,255,0.8)', 'left', 600, 1));
  txt(`HP ${Math.round(b.hp)} / ${b.maxHp}`, x, y + 366, 11, '#ffd75a');
  txt(`ENRAGE ${b.enrage}`, x, y + 386, 11, '#ffd75a');
}

function roomLogic(dt) {
  const r = G.room, p = G.player;
  if (!r.def.boss && !r.cleared && G.enemies.length === 0) {
    if (r.wave < r.def.waves.length - 1) {
      G.waveDelay -= dt;
      if (G.waveDelay <= 0) { nextWave(); G.waveDelay = 1; }
    } else {
      r.cleared = true;
      r.portal = { x: r.W / 2, y: 95 };   // before the gate in the back wall
      Sfx.play('soul');
    }
  }
  if (r.portal && !G.trans && dist(p, r.portal) < 70) G.trans = { t: 0, to: r.i + 1 };
  if (G.trans) {
    G.trans.t += dt;
    G.fade = Math.min(1, G.trans.t / 0.35);
    if (G.trans.t >= 0.4) { const to = G.trans.to; G.trans = null; if (G.trial) endTrial(); else enterRoom(to); }
  }
}

// ------------------------------------------------------------------ render

function render(alpha) {
  if (view.s * Math.min(VW, VH) < 1) return;   // opened in a hidden pane: no size yet, and drawing at size 0 is an error that would stop the loop for good
  sprFrame();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
  if (G.state === 'title') Title.draw();
  else if (G.state === 'bestiary') Bestiary.draw();
  else if (G.state === 'hub') drawHub();
  else drawRun(alpha);
  uiStart();   // (most screens have already)
  if (G.toast) {
    ctx.globalAlpha = Math.min(1, G.toast.t);
    panel(VW / 2 - 330, 150, 660, 46);
    txt(G.toast.text, VW / 2, 180, 15, '#cfeaff', 'center', 700, 2);
    ctx.globalAlpha = 1;
  }
  drawVersion();
  uiEnd();
  ctx.restore();
}

function withCam(fn) {
  ctx.save();
  Cam.apply(ctx);
  fn();
  ctx.restore();
}

// Draw entities at positions between the last two steps.
function interpOn(list, a) {
  for (const e of list) {
    if (e.px === undefined) continue;
    e._sx = e.x; e._sy = e.y; e._sz = e.z;
    e.x = lerp(e.px, e.x, a); e.y = lerp(e.py, e.y, a);
    if (e.z !== undefined) e.z = lerp(e.pz, e.z, a);
  }
}
function interpOff(list) {
  for (const e of list) {
    if (e._sx === undefined) continue;
    e.x = e._sx; e.y = e._sy; e.z = e._sz;
    e._sx = undefined;
  }
}

// Draws fn into the scene at the world view (ctx is the scene meanwhile), then puts the scene on
// the screen through the lens.
function inScene(fn, o) {
  const main = ctx;
  ctx = Lens.beginWorld();
  try { fn(); } finally { ctx = main; }
  Lens.end(ctx, o);
}

function drawWorld(alpha) {
  const r = G.room, p = G.player, b = G.boss;
  const hideBoss = G.cine && G.cine.t > 1.6;
  const list = [p, ...G.enemies, ...G.allies].filter(e => !(hideBoss && e === b) && !e.absent && !e.hidden);
  const all = list.concat(G.corpses);
  if (r.carcass && !r.carcass.gone) all.push(r.carcass);
  const { props } = roomArt(r);
  Light.build(r);
  for (const e of [...all, ...G.enemies, ...G.allies]) if (e.hidden || all.includes(e)) e.lit = { light: Light.at(e.x, e.y), rim: r.art.rim };

  // the sharp band of the tilt-shift follows the hunter
  const eye = G.state === 'bestiary' ? Bestiary.mon : p, fy = VH / 2 + Cam.zoom * (scrY(eye.x, eye.y, 30) - Cam.y);
  Lens.focus = lerp(Lens.focus, clamp(fy, VH * 0.36, VH * 0.68), 0.12);

  inScene(() => {
    drawRoomPix(ctx, r);

    // shadows: one thrown by the strongest light, and one underfoot
    for (const e of all) {
      const li = e.lit.light, st = e.rig && e.rig.spr, a = e.dead && e.fade !== undefined ? e.fade : 1;
      sprShadow(ctx, st, scrX(e.x, e.y), scrY(e.x, e.y), li.sx, li.sy, li.sh * a * (1 - Math.min(0.8, (e.z || 0) / 250)));
    }
    const under = [];
    for (const e of [...all, ...G.enemies, ...G.allies].filter((q, i, l) => l.indexOf(q) === i && !(q.def && q.def.rooted) && (!q.hidden || q.def))) {
      const k = 1 - Math.min(0.6, (e.z || 0) / 400), rx = (e.isBoss ? e.r * 1.35 : e.r * 1.05) * k;
      under.push([e.x, e.y, rx, e.dead && e.fade !== undefined ? e.fade : 1]);
    }
    drawUnderfoot(ctx, under);

    Light.apply(ctx);
    drawRoomFires(ctx, r);
    if (r.pit) for (const c of r.cages) c.drawEyes(ctx);

    FX.drawGround(ctx);   // solid pixels, so it goes under everything that can hurt: burning floor, then warnings

    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const h of G.hazards) {
      const a = Math.min(1, h.life) * (0.28 + Math.sin(G.time * 12 + h.x) * 0.06);
      onGround(ctx, h.x, h.y, () => glow(ctx, 0, 0, h.r * 1.7, '#ff5a1a', a));
    }
    ctx.restore();
    drawBurning(ctx, G.hazards);
    drawFoePools(ctx, list.filter(e => e !== p && e.team !== 'ally').map(e => [e.x, e.y, e.r * (e.isBoss ? 1.9 : 2.1), e.isBoss ? '#ff5a2a' : '#ff3a2a']));

    if (r.portal) drawPortal(ctx, scrX(r.portal.x, r.portal.y), scrY(r.portal.x, r.portal.y, 58), 62, '#4a9cff', G.time);

    for (const e of G.corpses) if (e.kit && e.kit.ground) e.kit.ground(e, ctx);
    for (const e of [...list, ...G.enemies.filter(q => q.hidden), ...G.allies.filter(q => q.hidden)]) e.drawGround(ctx);
    for (const pr of G.projectiles) if (pr.drawMark) pr.drawMark(ctx);

    for (const s of G.souls) {
      if (Math.random() < 0.3) FX.smoke(s.x, s.y, '#6a4cff', { z: 30, size: 7, spread: 8 });
      drawSoul(ctx, s, dist(p, s) < 90 && s.hold > 0 ? s.hold / 0.6 : 0);
    }

    FX.drawGhosts(ctx);
    const items = all.concat(props), fires = torchList(r);
    items.sort((a, c) => depthOf(a) - depthOf(c));
    for (const e of items) {
      if (!e.st) { e.draw(ctx, alpha); continue; }
      const li = Light.at(e.x, e.y + 20);
      sprDraw(ctx, e.st, scrX(e.x, e.y), scrY(e.x, e.y, e.z), { shade: li.shade, rimL: li.L, rimR: li.R });
      if (e.fire !== undefined) { const t = fires[e.fire]; pixFlame(ctx, t.x, t.y, t.z, t.lit, r.art.flame, e.fire * 3.7, true); }
    }
    Lens.chunky(g => { FX.drawFlames(g); if (!p.absent) p.drawFront(g); FX.drawSlashes(g, G.settings.style); });
    for (const pr of G.projectiles) pr.draw(ctx);
    drawAir(ctx, r);
    FX.draw(ctx);
    drawMotes(ctx, r);
  });

}

// Words that belong to things in the world. Call it after uiStart.
function drawWorldText() {
  const r = G.room, p = G.player;
  withCam(() => {
    if (r.portal) txt(G.trial ? 'LEAVE' : 'ENTER', scrX(r.portal.x, r.portal.y), scrY(r.portal.x, r.portal.y) + 34, 13, '#d4ecff', 'center', 700, 4, 'line');
    for (const s of G.souls) {
      if (dist(p, s) < 90) txt('HOLD [F]  ARISE', scrX(s.x, s.y), scrY(s.x, s.y, 78), 13, '#d8ccff', 'center', 700, 2, 'line');
    }
    FX.drawTexts(ctx);
  });
}

function drawRun(alpha) {
  const ents = [G.player, ...G.enemies, ...G.allies, ...G.projectiles, ...G.corpses];
  interpOn(ents, alpha);
  drawWorld(alpha);
  // impact frame: the struck body alone, pure white, on a darkened screen
  const imp = G.impact;
  if (imp && imp.t > 0 && imp.target && !imp.target.dead) {
    ctx.fillStyle = 'rgba(0,0,6,0.6)'; ctx.fillRect(0, 0, VW, VH);
    withCam(() => { const t = imp.target, f = t.flash; t.flash = 1; t.draw(ctx, alpha); t.flash = f; });
  }
  interpOff(ents);

  const p = G.player;
  if (G.slowT > 0 && G.sub === 'play') { ctx.fillStyle = 'rgba(40,120,255,0.10)'; ctx.fillRect(0, 0, VW, VH); }
  if (p.hurtFlash > 0) { ctx.fillStyle = `rgba(255,30,20,${p.hurtFlash * 0.7})`; ctx.fillRect(0, 0, VW, VH); }
  if (p.hp < p.maxHp * 0.3 && !p.dead) {
    ctx.globalAlpha = 0.25 + Math.sin(G.time * 6) * 0.1;
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff5040'; ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  if (G.sub === 'arisePrompt') withCam(() => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, scrX(G.boss.x, G.boss.y), scrY(G.boss.x, G.boss.y, 40), 150 + G.hold * 160, '#6a4cff', 0.25 + G.hold * 0.5);
    ctx.restore();
  });

  if (G.sub === 'cine') drawCineScene();
  uiStart();
  if (G.sub !== 'cine') drawWorldText();
  if (imp && imp.rim > 0) edgeFade('#b8d2ff', 0.45, 0.95, 0.55 * Math.ceil(clamp(imp.rim / 0.12, 0, 1) * 4) / 4);
  if (Stage.lb > 0.01) letterbox(74 * Stage.lb);
  if (G.sub === 'cine') drawCine();
  else if (G.sub !== 'results' && G.sub !== 'dead') drawHud();
  if (G.lab) drawLab();

  const b = G.boss;
  if (b && b.state === 'intro') drawBossIntro(b);

  if (G.sub === 'status') {
    box(0, 0, VW, VH, 'rgba(0,0,0,0.6)');
    drawStatusPanel(270, 80, 740, 540);
    if (G.trial && btn(VW / 2 - 120, 678, 240, 32, 'LEAVE TRIAL', { size: 12 })) { endTrial(); return; }
    txt('C / ESC  -  RESUME', VW / 2, 638, 14, '#dcecff', 'center', 700, 3, 'line');
  }
  if (G.sub === 'arisePrompt') drawArisePrompt();
  if (G.sub === 'results') drawResults();
  if (G.sub === 'dead') drawDead();

  if (G.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${G.fade})`);
}

function drawArisePrompt() {
  const res = G.results;
  panel(VW / 2 - 300, 470, 600, 150);
  txt('THE SHADOW OF ASHFANG CAN BE EXTRACTED', VW / 2, 510, 16, '#cfeaff', 'center', 700, 3);
  txt(`DOMINANCE ${res.dom.total}  -  ${GRADES[res.dom.grade].toUpperCase()} GRADE`, VW / 2, 540, 15, GRADE_COL[res.dom.grade], 'center', 800, 3);
  txt('HOLD  [F]', VW / 2, 586, 24, '#ffffff', 'center', 800, 8);
  bar(VW / 2 - 120, 598, 240, 6, G.hold, '#b49cff');
}

function drawCineScene() {
  const b = G.boss, p = G.player, t = G.cine.t;
  for (const e of [b, p]) e.lit = {};
  inScene(() => {
    // the room falls away into the dark around them
    drawRoomPix(ctx, G.room);
    Light.amb = [0.3, 0.24, 0.6].map(v => v * (1 - Math.min(0.75, t * 1.5)));
    Light.list = [];
    Light.apply(ctx);
    // the corpse, the black flame climbing it, then the shadow standing up out of it
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    onGround(ctx, b.x, b.y, () => glow(ctx, 0, 0, 260, '#6a4cff', clamp(t / 0.6, 0, 1) * 0.6));
    ctx.restore();
    b.draw(ctx, 1);
    b.drawArise(ctx, t);
    Lens.chunky(g => FX.drawFlames(g));
    p.draw(ctx, 1);
    FX.draw(ctx);
  });
}

function drawCine() {
  const t = G.cine.t;
  withCam(() => FX.drawTexts(ctx));
  // letterbox and the word itself
  letterbox(70);
  if (t > 3.6 && t < 5.2) {
    const k = easeOut(clamp((t - 3.6) / 0.4, 0, 1)), out = clamp((5.2 - t) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = k * out;
    ctx.translate(VW / 2, 190); ctx.scale(2.2 - k * 1.2, 2.2 - k * 1.2);
    txt('ARISE', 0, 30, 96, '#ffffff', 'center', 800, 28, '#7a5cff');
    ctx.restore();
  }
  if (t > 4.2) {
    const g = G.results.dom.grade;
    ctx.globalAlpha = clamp((t - 4.2) / 0.4, 0, 1);
    panel(VW / 2 - 290, 520, 580, 96);
    txt('ASHFANG HAS BECOME YOUR SHADOW', VW / 2, 558, 17, '#cfeaff', 'center', 700, 4);
    txt(`${GRADES[g].toUpperCase()} GRADE   -   COST 5   -   VANGUARD`, VW / 2, 590, 14, GRADE_COL[g], 'center', 800, 3);
    ctx.globalAlpha = 1;
  }
}

window.addEventListener('load', boot);
