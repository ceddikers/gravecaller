'use strict';
// Game flow: hub, gate rooms, boss fight, Arise, results.
//
// The world runs on a fixed 1/120 s step. Rendering happens once per display frame and draws
// positions interpolated between the last two steps, so motion is smooth at any refresh rate.
// Effects, the camera and menus run in real time; hit-stop freezes only the world.

let canvas, ctx, vignette;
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
  vignette = document.createElement('canvas');
  vignette.width = VW; vignette.height = VH;
  const g = vignette.getContext('2d');
  const gr = g.createRadialGradient(VW / 2, VH / 2, VH * 0.5, VW / 2, VH / 2, VH * 1.05);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  if (/[?&]run\b/.test(location.search)) startRun();
  // ?step: drive the loop from a timer, for automated checks in a hidden browser pane
  const stepMode = /[?&]step\b/.test(location.search);
  let last = performance.now();
  const loop = now => {
    const rdt = Math.min(0.05, (now - last) / 1000);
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
  view.s = s * dpr; view.ox = Input.view.ox * dpr; view.oy = Input.view.oy * dpr;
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
  FX.update(rdt);
  if (G.state === 'run' && G.sub !== 'cine') updateCamera(rdt, alpha);
  render(alpha);
  if (steps > 0 || !simRunning()) Input.endFrame();
}

// Real-time things: menus, pause, the Arise prompt and cinematic, banners.
function frameUpdate(rdt) {
  if (G.toast) { G.toast.t -= rdt; if (G.toast.t <= 0) G.toast = null; }
  if (G.state === 'title') { Title.update(rdt); return; }
  if (G.state === 'hub' && Input.pressed.Escape) { Title.enter(); return; }
  if (G.state !== 'run') return;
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
  for (const e of [G.player, ...G.enemies, ...G.allies, ...G.projectiles]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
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
        Sfx.play('command');
        FX.ring(tg.x, tg.y, 140, 20, '#9a7bff', 0.4, 6);
        FX.text(p.x, p.y, 'STRIKE', '#b49cff', 24, 120);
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
  if (b && b.state === 'intro') { tx = lerp(px, b.x, 0.75); ty = lerp(py, b.y, 0.75) * TILT - 70; z = BASE_ZOOM * 1.15; }
  else if (G.sub === 'arisePrompt') { tx = lerp(px, b.x, 0.6); ty = lerp(py, b.y, 0.6) * TILT - 70; z = BASE_ZOOM * 1.15; }
  else {
    const m = G.mouseWorld;
    tx = px + clamp((m.x - px) * 0.14, -42, 42);
    ty = py * TILT - 45 + clamp((m.y - py) * TILT * 0.14, -28, 28);
  }
  Cam.update(rdt, tx, ty, z, G.room);
}

// ------------------------------------------------------------------ run flow

function startRun() {
  G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false };
  G.player = new Player();
  G.state = 'run'; G.sub = 'play';
  G.results = null; G.toast = null; G.trans = null; G.cine = null; G.lvlBanner = 0;
  enterRoom(0);
}

function enterRoom(i) {
  const def = ROOMS[i];
  G.room = { i, W: def.W, H: def.H, def, wave: -1, cleared: false, portal: null, arena: buildArena(def.W, def.H, !!def.boss) };
  G.enemies = []; G.allies = []; G.projectiles = []; G.hazards = []; G.souls = [];
  G.tokens = 0; G.boss = null; G.hitstop = 0; G.slowT = 0; G.lockInput = false; G.impact = null;
  FX.clear();
  const p = G.player;
  p.place(def.W / 2, def.H - 140);
  p.px = p.x; p.py = p.y;
  Cam.snap(p.x, p.y * TILT - 45);
  G.fade = 1;
  G.save.shadows.filter(s => s.deployed).forEach((s, k) => {
    const side = k % 2 ? 1 : -1;
    spawnWolf(s.type, p.x + side * (80 + Math.floor(k / 2) * 70), p.y + 30, 'ally', s.grade);
  });
  if (def.boss) {
    G.boss = new Ashfang(def.W / 2, 380);
    G.enemies.push(G.boss);
    G.lockInput = true;
    Object.assign(G.run, { time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false });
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
  const w = new Wolf(type, x, y, team, grade || 0);
  (team === 'ally' ? G.allies : G.enemies).push(w);
  FX.ring(x, y, 10, 60 + w.r, team === 'ally' ? '#7a5cff' : '#ff4a3a', 0.5, 5);
  return w;
}

function dropSoul(type, x, y) {
  const def = SHADOW_DEFS[type];
  if (!G.save.ariseUnlocked || !def || type === 'ashfang') return;
  const owned = G.save.shadows.filter(s => s.type === type).length;
  const pending = G.souls.filter(s => s.type === type).length;
  if (owned + pending >= def.max || Math.random() > WOLF[type].soul) return;
  G.souls.push({ x, y, type, life: 14, hold: 0 });
}

function raiseSoul(soul) {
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
  if (!n) return;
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
  const earned = { nopot: run.potions === 0, fast: run.time < 120, fang: run.fang, nohit: run.hits === 0, dodge: run.perfects >= 5 };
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
  Cam.update(rdt, b.x, b.y * TILT - 70, BASE_ZOOM * 1.25, G.room);
  if (c.t > 0.3 && c.t < 3) {
    for (let i = 0; i < 3; i++) FX.smoke(b.x, b.y, pick(['#7a5cff', '#4a6cff', '#b08cff']), { spread: 150, up: 420, life: 1.3, size: 16 });
  }
  if (c.t > 2.4 && !c.did.howl) {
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
  if (c.t > 4.6) G.sub = 'results';
}

function roomLogic(dt) {
  const r = G.room, p = G.player;
  if (!r.def.boss && !r.cleared && G.enemies.length === 0) {
    if (r.wave < r.def.waves.length - 1) {
      G.waveDelay -= dt;
      if (G.waveDelay <= 0) { nextWave(); G.waveDelay = 1; }
    } else {
      r.cleared = true;
      r.portal = { x: r.W / 2, y: 110 };
      Sfx.play('soul');
    }
  }
  if (r.portal && !G.trans && dist(p, r.portal) < 70) G.trans = { t: 0, to: r.i + 1 };
  if (G.trans) {
    G.trans.t += dt;
    G.fade = Math.min(1, G.trans.t / 0.35);
    if (G.trans.t >= 0.4) { const to = G.trans.to; G.trans = null; enterRoom(to); }
  }
}

// ------------------------------------------------------------------ render

function render(alpha) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
  if (G.state === 'title') Title.draw();
  else if (G.state === 'hub') drawHub();
  else drawRun(alpha);
  if (G.toast) {
    ctx.globalAlpha = Math.min(1, G.toast.t);
    panel(VW / 2 - 330, 150, 660, 46);
    txt(G.toast.text, VW / 2, 180, 15, '#cfeaff', 'center', 700, 2);
    ctx.globalAlpha = 1;
  }
  drawVersion();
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

function drawWorld(alpha) {
  const r = G.room, p = G.player, b = G.boss;
  drawArena(ctx, r, !!r.def.boss);

  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const h of G.hazards) {
    const a = Math.min(1, h.life) * (0.5 + Math.sin(G.time * 12 + h.x) * 0.1);
    onGround(ctx, h.x, h.y, () => glow(ctx, 0, 0, h.r * 1.5, '#ff5a1a', a));
  }
  ctx.restore();

  if (r.portal) {
    drawPortal(ctx, r.portal.x, r.portal.y * TILT - 50, 62, '#4a9cff', G.time);
    txt('ENTER', r.portal.x, r.portal.y * TILT + 40, 13, 'rgba(180,220,255,0.8)', 'center', 700, 4);
  }

  const hideBoss = G.cine && G.cine.t > 1.6;
  const list = [p, ...G.enemies, ...G.allies].filter(e => !(hideBoss && e === b));
  for (const e of list) e.drawGround(ctx);
  FX.drawGround(ctx);

  // pools of light so silhouettes read against the floor
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of list) {
    const col = e === p ? '#3f6cff' : e.team === 'ally' ? '#5a3cff' : e.isBoss ? '#ff5a2a' : '#ff3a2a';
    onGround(ctx, e.x, e.y, () => glow(ctx, 0, 0, e.r * (e.isBoss ? 4.2 : e === p ? 5 : 4.6), col, e === p ? 0.32 : 0.22));
  }
  ctx.restore();

  // contact shadows
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (const e of list) {
    const k = 1 - Math.min(0.6, (e.z || 0) / 400);
    const rx = (e.isBoss ? e.r * 1.9 : e.r * 1.3) * k;
    ctx.beginPath(); ctx.ellipse(e.x, e.y * TILT, rx, rx * 0.4, 0, 0, TAU); ctx.fill();
  }

  for (const s of G.souls) {
    const bob = Math.sin(G.time * 4 + s.x) * 5, sy = s.y * TILT - 30 + bob;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, s.x, sy, 34, '#7a5cff', Math.min(1, s.life / 2));
    glow(ctx, s.x, sy, 12, '#ffffff', 0.8);
    ctx.restore();
    if (Math.random() < 0.3) FX.smoke(s.x, s.y, '#6a4cff', { z: 30, size: 7, spread: 8 });
    if (dist(p, s) < 90) {
      txt('HOLD [F]  ARISE', s.x, sy - 48, 13, '#cdbfff', 'center', 700, 2);
      if (s.hold > 0) {
        ctx.strokeStyle = '#b49cff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(s.x, sy, 26, -Math.PI / 2, -Math.PI / 2 + TAU * s.hold / 0.6); ctx.stroke();
      }
    }
  }

  FX.drawGhosts(ctx);
  list.sort((a, c) => a.y - c.y);
  for (const e of list) { if (e === p) p.draw(ctx, alpha); else e.draw(ctx); }
  p.drawFront(ctx);
  for (const pr of G.projectiles) pr.draw(ctx);
  FX.draw(ctx);
}

function drawRun(alpha) {
  const ents = [G.player, ...G.enemies, ...G.allies, ...G.projectiles];
  interpOn(ents, alpha);
  withCam(() => drawWorld(alpha));
  // impact frame: the struck body alone, pure white, on a darkened screen
  const imp = G.impact;
  if (imp && imp.t > 0 && imp.target && !imp.target.dead) {
    ctx.fillStyle = 'rgba(0,0,6,0.6)'; ctx.fillRect(0, 0, VW, VH);
    withCam(() => { const f = imp.target.flash; imp.target.flash = 1; imp.target.draw(ctx, alpha); imp.target.flash = f; });
  }
  interpOff(ents);

  ctx.drawImage(vignette, 0, 0);
  const p = G.player;
  if (G.slowT > 0 && G.sub === 'play') { ctx.fillStyle = 'rgba(40,120,255,0.10)'; ctx.fillRect(0, 0, VW, VH); }
  if (p.hurtFlash > 0) { ctx.fillStyle = `rgba(255,30,20,${p.hurtFlash * 0.7})`; ctx.fillRect(0, 0, VW, VH); }
  if (p.hp < p.maxHp * 0.3 && !p.dead) {
    ctx.globalAlpha = 0.25 + Math.sin(G.time * 6) * 0.1;
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff5040'; ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  if (imp && imp.rim > 0) {
    const k = clamp(imp.rim / 0.12, 0, 1);
    const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 0.95);
    g.addColorStop(0, 'rgba(160,190,255,0)'); g.addColorStop(1, `rgba(190,215,255,${0.55 * k})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  }

  if (G.sub === 'cine') drawCine();
  else if (G.sub !== 'results' && G.sub !== 'dead') drawHud();

  const b = G.boss;
  if (b && b.state === 'intro') drawBossIntro(b);

  if (G.sub === 'status') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, VW, VH);
    drawStatusPanel(270, 80, 740, 540);
    txt('C / ESC  -  RESUME', VW / 2, 660, 14, 'rgba(200,225,255,0.7)', 'center', 700, 3);
  }
  if (G.sub === 'arisePrompt') drawArisePrompt();
  if (G.sub === 'results') drawResults();
  if (G.sub === 'dead') drawDead();

  if (G.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${G.fade})`; ctx.fillRect(0, 0, VW, VH); }
}

function drawArisePrompt() {
  const res = G.results, b = G.boss;
  panel(VW / 2 - 300, 470, 600, 150);
  txt('THE SHADOW OF ASHFANG CAN BE EXTRACTED', VW / 2, 510, 16, '#cfeaff', 'center', 700, 3);
  txt(`DOMINANCE ${res.dom.total}  -  ${GRADES[res.dom.grade].toUpperCase()} GRADE`, VW / 2, 540, 15, GRADE_COL[res.dom.grade], 'center', 800, 3);
  txt('HOLD  [F]', VW / 2, 586, 24, '#ffffff', 'center', 800, 8);
  bar(VW / 2 - 120, 598, 240, 6, G.hold, '#b49cff');
  withCam(() => {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, b.x, b.y * TILT - 40, 150 + G.hold * 160, '#6a4cff', 0.25 + G.hold * 0.5);
    ctx.restore();
  });
}

function drawCine() {
  const c = G.cine, b = G.boss, p = G.player, t = c.t;
  ctx.fillStyle = `rgba(0,0,6,${Math.min(0.8, t * 1.6)})`; ctx.fillRect(0, 0, VW, VH);
  withCam(() => {
    const rise = easeOut(clamp((t - 0.7) / 1.5, 0, 1));
    const by = b.y * TILT;
    // pillar of shadow light
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const a = clamp(t / 0.6, 0, 1) * clamp((4.4 - t) / 1.2, 0, 1);
    const w = 150 + Math.sin(t * 20) * 10;
    const pg = ctx.createLinearGradient(b.x - w, 0, b.x + w, 0);
    pg.addColorStop(0, 'rgba(60,40,255,0)'); pg.addColorStop(0.5, `rgba(130,110,255,${0.5 * a})`); pg.addColorStop(1, 'rgba(60,40,255,0)');
    ctx.fillStyle = pg; ctx.fillRect(b.x - w, by - 900, w * 2, 930);
    onGround(ctx, b.x, b.y, () => glow(ctx, 0, 0, 260, '#6a4cff', a));
    ctx.restore();
    drawWolf(ctx, {
      x: b.x, y: b.y, z: -(1 - rise) * 40, fx: b.fx, s: 3, phase: 0,
      jaw: t > 2.4 && t < 3.5 ? 1 : 0, crouch: (1 - rise) * 1.2, spikes: true, fang: true,
      style: 'shadow', alpha: rise,
    });
    p.draw(ctx, 1);
    FX.draw(ctx);
  });
  // letterbox and the word itself
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, 70); ctx.fillRect(0, VH - 70, VW, 70);
  if (t > 0.35 && t < 2.6) {
    const k = easeOut(clamp((t - 0.35) / 0.5, 0, 1)), out = clamp((2.6 - t) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = k * out;
    ctx.translate(VW / 2, 190); ctx.scale(2.2 - k * 1.2, 2.2 - k * 1.2);
    ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 40;
    txt('ARISE', 14, 30, 96, '#ffffff', 'center', 800, 28);
    ctx.restore();
  }
  if (t > 2.8) {
    const g = G.results.dom.grade;
    ctx.globalAlpha = clamp((t - 2.8) / 0.4, 0, 1);
    panel(VW / 2 - 290, 520, 580, 96);
    txt('ASHFANG HAS BECOME YOUR SHADOW', VW / 2, 558, 17, '#cfeaff', 'center', 700, 4);
    txt(`${GRADES[g].toUpperCase()} GRADE   -   COST 5   -   VANGUARD`, VW / 2, 590, 14, GRADE_COL[g], 'center', 800, 3);
    ctx.globalAlpha = 1;
  }
}

window.addEventListener('load', boot);
