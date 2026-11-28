'use strict';
// Game flow: hub, gate rooms, boss fight, Arise, results. Also all HUD and menu drawing.

let canvas, ctx, vignette;
const view = { s: 1, ox: 0, oy: 0 };

function boot() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  Input.init(canvas);
  window.addEventListener('resize', resize);
  resize();
  G.save = loadSave();
  G.state = 'hub';
  vignette = document.createElement('canvas');
  vignette.width = VW; vignette.height = VH;
  const g = vignette.getContext('2d');
  const gr = g.createRadialGradient(VW / 2, VH / 2, VH * 0.5, VW / 2, VH / 2, VH * 1.05);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  let last = performance.now();
  const loop = now => {
    const rdt = Math.min(0.033, (now - last) / 1000);
    last = now;
    G.time += rdt;
    update(rdt);
    render();
    Input.endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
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

// ------------------------------------------------------------------ Run flow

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
  G.tokens = 0; G.boss = null; G.hitstop = 0; G.slowT = 0; G.lockInput = false;
  FX.clear();
  const p = G.player;
  p.x = def.W / 2; p.y = def.H - 110; p.kx = p.ky = 0; p.z = 0; p.state = 'idle'; p.buf = null;
  G.cam.x = p.x; G.cam.y = p.y; G.cam.zoom = BASE_ZOOM; G.fade = 1;
  G.save.shadows.filter(s => s.deployed).forEach((s, k) => {
    const side = k % 2 ? 1 : -1;
    spawnWolf(s.type, p.x + side * (80 + Math.floor(k / 2) * 70), p.y + 20, 'ally', s.grade);
  });
  if (def.boss) {
    G.boss = new Ashfang(def.W / 2, 300);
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
        if (Math.hypot(x - p.x, y - p.y) > 340) break;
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
  FX.text(soul.x, soul.y - 70, 'ARISE', '#b49cff', 28);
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
    FX.text(p.x, p.y - 112, 'LEVEL UP', '#7fe0ff', 34);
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
  FX.update(rdt);
  moveCam(rdt, b.x, b.y - 60, 1.3);
  if (c.t > 0.3 && c.t < 3) {
    for (let i = 0; i < 3; i++) FX.smoke(b.x, b.y, pick(['#7a5cff', '#4a6cff', '#b08cff']), { spread: 150, up: 420, life: 1.3, size: 16 });
  }
  if (c.t > 2.4 && !c.did.howl) {
    c.did.howl = true;
    Sfx.play('roar'); Sfx.play('howl'); FX.shake(20);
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

// ------------------------------------------------------------------ Update

function update(rdt) {
  if (G.toast) { G.toast.t -= rdt; if (G.toast.t <= 0) G.toast = null; }
  if (G.state !== 'run') return;
  G.fade = Math.max(0, G.fade - rdt * 2.5);
  G.lvlBanner -= rdt;
  const pause = Input.pressed.KeyC || Input.pressed.Escape;
  if (G.sub === 'play') {
    if (pause) { G.sub = 'status'; return; }
    stepWorld(rdt);
    roomLogic(rdt);
  } else if (G.sub === 'status') {
    if (pause) G.sub = 'play';
  } else if (G.sub === 'arisePrompt') {
    stepWorld(rdt);
    G.hold = Input.keys.KeyF ? G.hold + rdt : Math.max(0, G.hold - rdt * 2);
    if (G.hold >= 1) startCine();
  } else if (G.sub === 'cine') {
    updateCine(rdt);
  } else {
    stepWorld(rdt); // results and death screens keep the scene alive behind the panel
  }
}

function stepWorld(rdt) {
  const p = G.player, c = G.cam;
  G.mouseWorld.x = (Input.mouse.x - VW / 2) / c.zoom + c.x;
  G.mouseWorld.y = (Input.mouse.y - VH / 2) / c.zoom + c.y;
  if (G.hitstop > 0) { G.hitstop -= rdt; return; }
  G.slowT -= rdt;
  const slow = G.slowT > 0;
  const edt = rdt * (slow ? 0.25 : 1);
  p.update(rdt * (slow ? 0.85 : 1));
  for (const e of G.enemies) e.update(edt);
  for (const a of G.allies) a.update(edt);
  for (const pr of G.projectiles) pr.update(rdt);

  for (const h of G.hazards) {
    h.life -= edt; h.tick -= edt;
    if (Math.random() < edt * 12) FX.smoke(h.x, h.y, '#ff6a20', { spread: h.r * 0.7, size: 12, life: 0.7 });
    if (h.tick <= 0 && !p.dead && p.z < 10 && Math.hypot(p.x - h.x, p.y - h.y) < h.r) {
      h.tick = 0.5;
      p.takeHit(5, null, { hazard: true });
    }
  }

  // souls and the Command key
  if (G.sub === 'play' && !G.lockInput && !p.dead) {
    let near = null, nd = 90;
    for (const s of G.souls) { const d = dist(p, s); if (d < nd) { nd = d; near = s; } }
    for (const s of G.souls) { s.life -= rdt; if (s !== near) s.hold = 0; }
    if (near) {
      near.hold = Input.keys.KeyF ? near.hold + rdt : 0;
      if (near.hold >= 0.6) raiseSoul(near);
    } else if (Input.pressed.KeyF && p.cd.f <= 0 && G.allies.length) {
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
        FX.text(p.x, p.y - 100, 'STRIKE', '#b49cff', 24);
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
    if (!['intro', 'dying', 'corpse'].includes(b.state) && !p.dead) G.run.time += rdt;
  }

  FX.update(rdt);

  if (b && b.state === 'intro') moveCam(rdt, lerp(p.x, b.x, 0.75), lerp(p.y, b.y, 0.75), 1.25);
  else if (G.sub === 'arisePrompt') moveCam(rdt, lerp(p.x, b.x, 0.6), lerp(p.y, b.y, 0.6) - 30, 1.25);
  else moveCam(rdt, p.x + (G.mouseWorld.x - p.x) * 0.14, p.y - 20 + (G.mouseWorld.y - p.y) * 0.14, BASE_ZOOM);
}

function moveCam(rdt, tx, ty, zoom) {
  const c = G.cam, r = G.room;
  c.zoom = lerp(c.zoom, zoom, 1 - Math.exp(-5 * rdt));
  c.x = lerp(c.x, tx, 1 - Math.exp(-7 * rdt));
  c.y = lerp(c.y, ty, 1 - Math.exp(-7 * rdt));
  const hw = VW / 2 / c.zoom, hh = VH / 2 / c.zoom;
  const minX = hw - 120, maxX = r.W + 120 - hw, minY = hh - 170, maxY = r.H + 90 - hh;
  c.x = minX > maxX ? r.W / 2 : clamp(c.x, minX, maxX);
  c.y = minY > maxY ? (r.H - 80) / 2 : clamp(c.y, minY, maxY);
}

function roomLogic(rdt) {
  const r = G.room, p = G.player;
  if (!r.def.boss && !r.cleared && G.enemies.length === 0) {
    if (r.wave < r.def.waves.length - 1) {
      G.waveDelay -= rdt;
      if (G.waveDelay <= 0) { nextWave(); G.waveDelay = 1; }
    } else {
      r.cleared = true;
      r.portal = { x: r.W / 2, y: 80 };
      Sfx.play('soul');
    }
  }
  if (r.portal && !G.trans && dist(p, r.portal) < 62) G.trans = { t: 0, to: r.i + 1 };
  if (G.trans) {
    G.trans.t += rdt;
    G.fade = Math.min(1, G.trans.t / 0.35);
    if (G.trans.t >= 0.4) { const to = G.trans.to; G.trans = null; enterRoom(to); }
  }
}

// ------------------------------------------------------------------ Drawing helpers

const BASE_ZOOM = 1.15;
const FONT = '"Segoe UI", "Trebuchet MS", sans-serif';

function txt(s, x, y, size, color = '#dfeaff', align = 'left', weight = 600, spacing = 0) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  if ('letterSpacing' in ctx) ctx.letterSpacing = spacing + 'px';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
}

function bar(x, y, w, h, k, color, lagK) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x, y, w, h);
  if (lagK !== undefined) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x, y, w * clamp(lagK, 0, 1), h); }
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(k, 0, 1), h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y, w * clamp(k, 0, 1), h * 0.35);
}

// The blue "System" window used for every menu.
function panel(x, y, w, h, title) {
  ctx.save();
  ctx.shadowColor = 'rgba(50,140,255,0.55)'; ctx.shadowBlur = 26;
  ctx.fillStyle = 'rgba(4,10,26,0.93)'; ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#3f9cff'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.strokeStyle = 'rgba(63,156,255,0.25)'; ctx.strokeRect(x + 6.5, y + 6.5, w - 12, h - 12);
  ctx.strokeStyle = '#cfeaff'; ctx.lineWidth = 2.5;
  const L = 16;
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + dx * L, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * L); ctx.stroke();
  }
  if (title) {
    txt(title, x + w / 2, y + 40, 21, '#cfeaff', 'center', 700, 5);
    ctx.fillStyle = 'rgba(63,156,255,0.6)'; ctx.fillRect(x + 30, y + 56, w - 60, 1.5);
  }
  ctx.restore();
}

function btn(x, y, w, h, label, o = {}) {
  const m = Input.mouse;
  const hov = !o.disabled && m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
  ctx.save();
  ctx.fillStyle = o.active ? 'rgba(60,150,255,0.34)' : hov ? 'rgba(60,150,255,0.24)' : 'rgba(20,45,90,0.35)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = o.disabled ? 'rgba(120,140,170,0.3)' : (hov || o.active) ? '#cfeaff' : '#3f9cff';
  ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  txt(label, x + w / 2, y + h / 2 + (o.size || 15) * 0.36, o.size || 15, o.disabled ? 'rgba(160,180,210,0.4)' : '#e6f3ff', 'center', 700, 2);
  ctx.restore();
  if (hov && m.lp) { m.lp = false; Sfx.play('ui'); return true; }
  return false;
}

// ------------------------------------------------------------------ Render

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
  if (G.state === 'hub') drawHub();
  else drawRun();
  if (G.toast) {
    const a = Math.min(1, G.toast.t);
    ctx.globalAlpha = a;
    panel(VW / 2 - 330, 150, 660, 46);
    txt(G.toast.text, VW / 2, 180, 15, '#cfeaff', 'center', 700, 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function withCam(fn) {
  const c = G.cam, sh = FX.shakeAmt;
  ctx.save();
  ctx.translate(VW / 2 + rand(-sh, sh), VH / 2 + rand(-sh, sh));
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-c.x, -c.y);
  fn();
  ctx.restore();
}

function drawWorld() {
  const r = G.room, p = G.player, b = G.boss;
  drawArena(ctx, r, !!r.def.boss);

  // ember patches
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const h of G.hazards) {
    const a = Math.min(1, h.life) * (0.5 + Math.sin(G.time * 12 + h.x) * 0.1);
    ctx.save(); ctx.translate(h.x, h.y); ctx.scale(1, 0.62);
    glow(ctx, 0, 0, h.r * 1.5, '#ff5a1a', a);
    ctx.restore();
  }
  ctx.restore();

  if (r.portal) {
    drawPortal(ctx, r.portal.x, r.portal.y - 50, 62, '#4a9cff', G.time);
    ctx.save(); txt('ENTER', r.portal.x, r.portal.y + 40, 13, 'rgba(180,220,255,0.8)', 'center', 700, 4); ctx.restore();
  }

  const hideBoss = !!G.cine && G.cine.t > 1.6; // the corpse is gone once its shadow has risen
  const list = [p, ...G.enemies, ...G.allies].filter(e => !(hideBoss && e === b));
  for (const e of list) e.drawGround(ctx);
  FX.drawGround(ctx);

  // pools of light so the silhouettes read against the floor
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of list) {
    const col = e === p ? '#3f6cff' : e.team === 'ally' ? '#5a3cff' : e.isBoss ? '#ff5a2a' : '#ff3a2a';
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(1, 0.5);
    glow(ctx, 0, 0, e.r * (e.isBoss ? 4.2 : 4.6), col, e === p ? 0.3 : 0.22);
    ctx.restore();
  }
  ctx.restore();

  // contact shadows
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (const e of list) {
    const k = 1 - Math.min(0.6, (e.z || 0) / 400);
    const rx = (e.isBoss ? e.r * 1.9 : e.r * 1.25) * k;
    ctx.beginPath(); ctx.ellipse(e.x, e.y, rx, rx * 0.36, 0, 0, TAU); ctx.fill();
  }

  // soul wisps
  for (const s of G.souls) {
    const bob = Math.sin(G.time * 4 + s.x) * 5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, s.x, s.y - 30 + bob, 34, '#7a5cff', Math.min(1, s.life / 2));
    glow(ctx, s.x, s.y - 30 + bob, 12, '#ffffff', 0.8);
    ctx.restore();
    if (Math.random() < 0.3) FX.smoke(s.x, s.y, '#6a4cff', { z: 30, size: 7, spread: 8 });
    if (dist(p, s) < 90) {
      txt('HOLD [F]  ARISE', s.x, s.y - 78, 13, '#cdbfff', 'center', 700, 2);
      if (s.hold > 0) {
        ctx.strokeStyle = '#b49cff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(s.x, s.y - 30 + bob, 26, -Math.PI / 2, -Math.PI / 2 + TAU * s.hold / 0.6); ctx.stroke();
      }
    }
  }

  for (const g of FX.ghosts) drawPlayer(ctx, g, g.life / g.max * 0.7, true);
  list.sort((a, c) => a.y - c.y);
  for (const e of list) e.draw(ctx);
  for (const pr of G.projectiles) pr.draw(ctx);
  FX.draw(ctx);
}

function drawRun() {
  withCam(drawWorld);
  ctx.drawImage(vignette, 0, 0);
  const p = G.player;
  if (G.slowT > 0 && G.sub === 'play') { ctx.fillStyle = 'rgba(40,120,255,0.10)'; ctx.fillRect(0, 0, VW, VH); }
  if (p.hurtFlash > 0) { ctx.fillStyle = `rgba(255,30,20,${p.hurtFlash * 0.7})`; ctx.fillRect(0, 0, VW, VH); }
  if (p.hp < p.maxHp * 0.3 && !p.dead) {
    ctx.globalAlpha = 0.25 + Math.sin(G.time * 6) * 0.1;
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#ff5040'; ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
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

function drawBossIntro(b) {
  const k = clamp(b.t / 0.4, 0, 1) * clamp((1.9 - b.t) / 0.3, 0, 1);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VW, 74 * k); ctx.fillRect(0, VH - 74 * k, VW, 74 * k);
  ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(255,90,40,0.85)'; ctx.fillRect(90, 520, 6, 86);
  txt('ASHFANG', 114, 572, 62, '#ffffff', 'left', 800, 12);
  txt('THE KENNEL ALPHA', 118, 602, 18, '#ff9a6a', 'left', 600, 8);
  ctx.globalAlpha = 1;
}

function drawHud() {
  const p = G.player, s = G.save, b = G.boss, r = G.room;

  // room label and shadow squad
  txt('ASHEN KENNEL', 28, 36, 15, '#cfeaff', 'left', 700, 4);
  txt(`E-RANK GATE   ${r.def.boss ? 'BOSS' : 'ROOM ' + (r.i + 1) + ' / ' + (ROOMS.length - 1)}`, 28, 56, 12, 'rgba(180,210,255,0.7)', 'left', 600, 2);
  G.allies.forEach((a, i) => {
    const y = 84 + i * 26;
    txt(SHADOW_DEFS[a.type].name.toUpperCase(), 28, y + 4, 11, GRADE_COL[a.grade], 'left', 700, 2);
    bar(124, y - 5, 90, 6, a.hp / a.maxHp, '#7a5cff');
  });

  // health, mana, experience
  const hx = 28, hy = VH - 74;
  txt('LV ' + s.level, hx, hy - 12, 16, '#ffffff', 'left', 800, 2);
  if (s.points > 0) txt(`${s.points} POINTS  [C]`, hx + 70, hy - 12, 12, '#7fe0ff', 'left', 700, 2);
  bar(hx, hy, 320, 16, p.hp / p.maxHp, '#e0463c', p.hpLag / p.maxHp);
  txt(`${Math.ceil(p.hp)} / ${p.maxHp}`, hx + 312, hy + 13, 12, '#ffffff', 'right', 700);
  bar(hx, hy + 24, 250, 9, p.mp / p.maxMp, '#3f8cff');
  bar(0, VH - 5, VW, 5, s.xp / xpNeed(s.level), '#5fd0ff');

  // action bar
  const slots = [
    { key: 'LMB', label: 'CHAIN' },
    { key: 'RMB', label: 'SMASH' },
    { key: 'SPACE', label: 'DASH', cd: p.dashCd, max: p.dashCdMax },
    { key: 'Q', label: 'REND', cd: p.cd.q, max: REND.cd, dim: p.mp < REND.cost },
    { key: 'E', label: 'LUNGE', cd: p.cd.e, max: LUNGE.cd, locked: !s.linkSkill, dim: p.mp < LUNGE.cost },
    { key: 'F', label: 'STRIKE', cd: p.cd.f, max: 8, locked: !s.ariseUnlocked },
    { key: '1', label: 'POTION', count: p.potions, dim: p.potions === 0 },
  ];
  const sw = 62, x0 = VW / 2 - slots.length * (sw + 8) / 2;
  slots.forEach((sl, i) => {
    const x = x0 + i * (sw + 8), y = VH - 78;
    ctx.fillStyle = 'rgba(4,10,26,0.85)'; ctx.fillRect(x, y, sw, 52);
    ctx.strokeStyle = sl.locked ? 'rgba(120,140,170,0.3)' : '#3f9cff'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, sw, 52);
    const col = sl.locked || sl.dim ? 'rgba(160,180,210,0.35)' : '#e6f3ff';
    txt(sl.key, x + sw / 2, y + 22, 15, col, 'center', 800, 1);
    txt(sl.locked ? 'LOCKED' : sl.label, x + sw / 2, y + 41, 10, col, 'center', 700, 1.5);
    if (sl.cd > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      const k = clamp(sl.cd / sl.max, 0, 1);
      ctx.fillRect(x + 1, y + 1 + 50 * (1 - k), sw - 1, 50 * k);
    }
    if (sl.count !== undefined) txt('x' + sl.count, x + sw - 5, y + 13, 11, '#5cff9a', 'right', 800);
  });

  // chain pips: shows which finisher the next smash will be
  const cx = VW / 2, cy = VH - 102;
  for (let i = 0; i < 4; i++) {
    const lit = i < p.combo;
    ctx.save(); ctx.translate(cx - 39 + i * 26, cy); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = lit ? '#7fc4ff' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(-7, -7, 14, 14);
    if (lit) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 0, 16, '#4a9cff', 0.8); }
    ctx.restore();
  }
  txt('SMASH: ' + SMASH[p.combo].name, cx, cy - 18, 12, p.combo >= 3 ? '#ffd75a' : 'rgba(200,225,255,0.8)', 'center', 700, 3);

  // boss frame
  if (b && !['intro', 'corpse'].includes(b.state)) {
    const bw = 620, bx = VW / 2 - bw / 2, by = 44;
    txt('ASHFANG, THE KENNEL ALPHA', VW / 2, by - 10, 15, b.phase === 2 ? '#ffb070' : '#ffffff', 'center', 700, 5);
    bar(bx, by, bw, 14, b.hp / b.maxHp, b.phase === 2 ? '#ff7a2a' : '#d8392f');
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx + bw * 0.55, by - 3, 2, 20);
    bar(bx + 110, by + 22, bw - 220, 6, b.stagger / 100, b.down ? '#ffffff' : '#ffd75a');
    txt('STAGGER', bx + 100, by + 29, 10, 'rgba(255,220,130,0.8)', 'right', 700, 2);
    const run = G.run;
    txt(`PERFECT ${run.perfects}   STAGGER ${run.staggers}   HITS TAKEN ${run.hits}   ${b.fang ? 'FANG INTACT' : 'FANG BROKEN'}`,
      VW / 2, by + 52, 11, 'rgba(200,225,255,0.65)', 'center', 600, 2);
  }

  // level-up banner
  if (G.lvlBanner > 0) {
    ctx.globalAlpha = clamp(G.lvlBanner, 0, 1);
    panel(VW / 2 - 210, 196, 420, 64);
    txt('LEVEL UP', VW / 2, 224, 20, '#7fe0ff', 'center', 800, 8);
    txt(`LEVEL ${s.level}   -   PRESS [C] TO SPEND ${s.points} POINTS`, VW / 2, 246, 12, '#cfeaff', 'center', 600, 2);
    ctx.globalAlpha = 1;
  }

  // controls reminder in the first room
  if (r.i === 0) {
    const lines = ['WASD  move', 'LMB  light chain (up to 4)', 'RMB  smash - changes with chain length', 'SPACE  dash - dodge at the last moment', 'Q  Umbral Rend', '1  potion     C  status'];
    ctx.fillStyle = 'rgba(4,10,26,0.7)'; ctx.fillRect(VW - 320, 22, 296, 22 + lines.length * 20);
    lines.forEach((l, i) => txt(l, VW - 306, 46 + i * 20, 12, 'rgba(210,230,255,0.85)', 'left', 600, 1));
  }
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
    glow(ctx, b.x, b.y - 40, 150 + G.hold * 160, '#6a4cff', 0.25 + G.hold * 0.5);
    ctx.restore();
  });
}

function drawCine() {
  const c = G.cine, b = G.boss, p = G.player, t = c.t;
  ctx.fillStyle = `rgba(0,0,6,${Math.min(0.8, t * 1.6)})`; ctx.fillRect(0, 0, VW, VH);
  withCam(() => {
    const rise = easeOut(clamp((t - 0.7) / 1.5, 0, 1));
    // pillar of shadow light
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const a = clamp(t / 0.6, 0, 1) * clamp((4.4 - t) / 1.2, 0, 1);
    const w = 150 + Math.sin(t * 20) * 10;
    const pg = ctx.createLinearGradient(b.x - w, 0, b.x + w, 0);
    pg.addColorStop(0, 'rgba(60,40,255,0)'); pg.addColorStop(0.5, `rgba(130,110,255,${0.5 * a})`); pg.addColorStop(1, 'rgba(60,40,255,0)');
    ctx.fillStyle = pg; ctx.fillRect(b.x - w, b.y - 900, w * 2, 930);
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1, 0.5); glow(ctx, 0, 0, 260, '#6a4cff', a); ctx.restore();
    ctx.restore();
    drawWolf(ctx, {
      x: b.x, y: b.y + (1 - rise) * 50, z: 0, fx: b.fx, s: 3, phase: 0,
      jaw: t > 2.4 && t < 3.5 ? 1 : 0, crouch: (1 - rise) * 1.2, spikes: true, fang: true,
      style: 'shadow', alpha: rise,
    });
    drawPlayer(ctx, p);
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

const fmtTime = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

function drawResults() {
  const res = G.results, s = G.save;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, VW, VH);
  const x = VW / 2 - 330, y = 56, w = 660, h = 610;
  panel(x, y, w, h, 'GATE CLEARED');
  txt('CLEAR TIME', x + 50, y + 96, 13, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  txt(fmtTime(res.time), x + w - 50, y + 96, 18, '#ffffff', 'right', 800, 2);
  txt('EXPERIENCE', x + 50, y + 124, 13, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  txt('+' + res.xp, x + w - 50, y + 124, 18, '#7fe0ff', 'right', 800, 2);

  txt('DOMINANCE', x + 50, y + 168, 14, '#cfeaff', 'left', 700, 4);
  res.dom.parts.forEach((pt, i) => {
    const yy = y + 194 + i * 24;
    txt(pt[0].toUpperCase(), x + 70, yy, 12, 'rgba(200,220,255,0.75)', 'left', 600, 2);
    txt('+' + pt[1], x + w - 50, yy, 13, pt[1] > 0 ? '#ffffff' : 'rgba(160,180,210,0.4)', 'right', 700);
  });
  const ty = y + 194 + res.dom.parts.length * 24 + 12;
  ctx.fillStyle = 'rgba(63,156,255,0.4)'; ctx.fillRect(x + 50, ty - 20, w - 100, 1);
  txt('TOTAL', x + 70, ty + 4, 14, '#cfeaff', 'left', 700, 3);
  txt(`${res.dom.total}   ${GRADES[res.dom.grade].toUpperCase()}`, x + w - 50, ty + 4, 18, GRADE_COL[res.dom.grade], 'right', 800, 2);

  const sh = s.shadows.find(v => v.type === 'ashfang');
  const line = res.improved
    ? (res.prev < 0 ? `ASHFANG RAISED AT ${GRADES[res.dom.grade].toUpperCase()} GRADE`
      : `SHADOW GRADE UP: ${GRADES[res.prev].toUpperCase()} > ${GRADES[res.dom.grade].toUpperCase()}`)
    : `SHADOW STAYS ${GRADES[sh ? sh.grade : 0].toUpperCase()} - BEAT THAT GRADE TO IMPROVE IT`;
  txt(line, VW / 2, ty + 44, 14, res.improved ? '#b49cff' : 'rgba(200,220,255,0.7)', 'center', 700, 2);

  let fy = ty + 78;
  if (res.newFeats.length) {
    for (const f of res.newFeats) {
      txt(`FEAT: ${f.name.toUpperCase()}   +${FEAT_REWARD} POINTS`, VW / 2, fy, 13, '#ffd75a', 'center', 700, 2);
      fy += 22;
    }
  } else {
    txt(`FEATS ${Object.keys(s.feats).length} / ${FEATS.length}  -  SEE THE HUB FOR WHAT IS LEFT`, VW / 2, fy, 12, 'rgba(200,220,255,0.6)', 'center', 600, 2);
  }
  if (btn(x + 60, y + h - 70, 250, 46, 'RETURN TO HUB')) { G.state = 'hub'; G.hubTab = s.points > 0 ? 'status' : 'shadows'; }
  if (btn(x + w - 310, y + h - 70, 250, 46, 'RUN AGAIN')) startRun();
}

function drawDead() {
  ctx.fillStyle = 'rgba(20,0,0,0.6)'; ctx.fillRect(0, 0, VW, VH);
  txt('YOU DIED', VW / 2, 300, 72, '#ff5a4a', 'center', 800, 20);
  txt('EXPERIENCE AND SHADOWS ARE KEPT', VW / 2, 340, 14, 'rgba(255,200,190,0.8)', 'center', 600, 4);
  if (btn(VW / 2 - 270, 400, 250, 46, 'RETURN TO HUB')) { G.state = 'hub'; G.hubTab = 'status'; }
  if (btn(VW / 2 + 20, 400, 250, 46, 'TRY AGAIN')) startRun();
}

// ------------------------------------------------------------------ Menus

function drawStatusPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, s.points > 0 ? 'LEVEL UP' : 'STATUS');
  // derived numbers come from a throwaway player so the hub can show them too
  const p = G.state === 'run' ? G.player : (drawStatusPanel.tmp = drawStatusPanel.tmp || new Player());
  p.recalc();
  txt('E-RANK HUNTER', x + 50, y + 98, 14, 'rgba(180,210,255,0.8)', 'left', 600, 4);
  txt('LEVEL ' + s.level, x + 50, y + 132, 30, '#ffffff', 'left', 800, 3);
  bar(x + 250, y + 116, w - 300, 8, s.xp / xpNeed(s.level), '#5fd0ff');
  txt(`${s.xp} / ${xpNeed(s.level)} XP`, x + w - 50, y + 106, 12, 'rgba(200,220,255,0.7)', 'right', 600, 1);

  const derived = [['HEALTH', p.maxHp], ['MANA', p.maxMp], ['ATTACK', p.atkP], ['CRIT', Math.round(p.crit * 100) + '%'], ['SPEED', Math.round(p.aspd * 100) + '%']];
  derived.forEach((d, i) => {
    const dx = x + 50 + i * ((w - 100) / 5);
    txt(d[0], dx, y + 176, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
    txt(String(d[1]), dx, y + 200, 20, '#ffffff', 'left', 800);
  });

  txt(s.points > 0 ? `POINTS AVAILABLE: ${s.points}` : 'NO POINTS TO SPEND', x + 50, y + 250, 14, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.5)', 'left', 700, 3);
  STAT_INFO.forEach((st, i) => {
    const yy = y + 280 + i * 58;
    ctx.fillStyle = 'rgba(40,90,170,0.16)'; ctx.fillRect(x + 40, yy, w - 80, 48);
    txt(st.name, x + 60, yy + 30, 15, '#cfeaff', 'left', 700, 4);
    txt(String(s.stats[st.id]), x + 250, yy + 32, 22, '#ffffff', 'left', 800);
    txt(st.desc, x + 310, yy + 30, 12, 'rgba(200,220,255,0.7)', 'left', 600, 1);
    if (btn(x + w - 100, yy + 6, 44, 36, '+', { disabled: s.points <= 0, size: 20 })) {
      s.stats[st.id]++; s.points--;
      if (G.state === 'run') {
        const before = G.player.maxHp;
        G.player.recalc();
        G.player.hp += G.player.maxHp - before;
      }
      writeSave();
    }
  });
}

function drawShadowsPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'SHADOWS');
  const used = deployedCost(s.shadows);
  txt('COMMAND', x + 50, y + 100, 14, 'rgba(180,210,255,0.8)', 'left', 600, 4);
  for (let i = 0; i < s.command; i++) {
    ctx.fillStyle = i < used ? '#8a6cff' : 'rgba(255,255,255,0.12)';
    ctx.fillRect(x + 170 + i * 30, y + 86, 22, 16);
  }
  txt(`${used} / ${s.command}`, x + 180 + s.command * 30, y + 100, 15, '#ffffff', 'left', 800, 2);
  txt('Your most expensive deployed shadow is the Vanguard and costs only 1.', x + 50, y + 128, 12, 'rgba(200,220,255,0.7)', 'left', 600, 0.5);

  if (!s.shadows.length) {
    txt('NO SHADOWS YET', x + w / 2, y + 250, 18, 'rgba(200,220,255,0.6)', 'center', 700, 5);
    txt('Defeat Ashfang, then hold [F] to raise it.', x + w / 2, y + 282, 13, 'rgba(200,220,255,0.6)', 'center', 600, 1);
    txt('After that, fallen wolves sometimes leave a soul you can raise too.', x + w / 2, y + 304, 13, 'rgba(200,220,255,0.6)', 'center', 600, 1);
    return;
  }
  const van = vanguardOf(s.shadows);
  const order = { ashfang: 0, ridgeback: 1, fangling: 2 };
  [...s.shadows].sort((a, b) => order[a.type] - order[b.type]).forEach((sh, i) => {
    const def = SHADOW_DEFS[sh.type], yy = y + 150 + i * 50;
    if (yy > y + h - 60) return;
    ctx.fillStyle = sh.deployed ? 'rgba(110,80,255,0.18)' : 'rgba(40,90,170,0.14)';
    ctx.fillRect(x + 40, yy, w - 80, 42);
    txt(def.name.toUpperCase(), x + 60, yy + 27, 15, '#ffffff', 'left', 700, 3);
    txt(GRADES[sh.grade].toUpperCase(), x + 210, yy + 27, 12, GRADE_COL[sh.grade], 'left', 700, 3);
    txt(sh === van ? `COST 1  (VANGUARD, NORMALLY ${def.cost})` : `COST ${def.cost}`, x + 340, yy + 27, 12, sh === van ? '#b49cff' : 'rgba(200,220,255,0.75)', 'left', 600, 1);
    if (sh.deployed) {
      if (btn(x + w - 170, yy + 5, 110, 32, 'RECALL', { size: 12 })) { sh.deployed = false; writeSave(); }
    } else if (btn(x + w - 170, yy + 5, 110, 32, 'DEPLOY', { size: 12, disabled: !canDeploy(s, sh) })) {
      sh.deployed = true; writeSave();
    }
  });
}

function drawFeatsPanel(x, y, w, h) {
  const s = G.save;
  panel(x, y, w, h, 'ASHFANG MASTERY');
  txt(`CLEARS  ${s.clears}`, x + 50, y + 98, 13, 'rgba(200,220,255,0.8)', 'left', 600, 3);
  txt(`BEST TIME  ${s.bestTime === null ? '-' : fmtTime(s.bestTime)}`, x + 220, y + 98, 13, 'rgba(200,220,255,0.8)', 'left', 600, 3);
  const sh = s.shadows.find(v => v.type === 'ashfang');
  txt(`SHADOW  ${sh ? GRADES[sh.grade].toUpperCase() : 'NOT RAISED'}`, x + 450, y + 98, 13, sh ? GRADE_COL[sh.grade] : 'rgba(200,220,255,0.5)', 'left', 700, 3);
  FEATS.forEach((f, i) => {
    const yy = y + 122 + i * 52, done = !!s.feats[f.id];
    ctx.fillStyle = done ? 'rgba(255,215,90,0.10)' : 'rgba(40,90,170,0.14)';
    ctx.fillRect(x + 40, yy, w - 80, 44);
    txt(done ? 'DONE' : 'OPEN', x + 60, yy + 28, 11, done ? '#ffd75a' : 'rgba(160,180,210,0.5)', 'left', 800, 2);
    txt(f.name.toUpperCase(), x + 120, yy + 20, 14, done ? '#ffd75a' : '#ffffff', 'left', 700, 3);
    txt(f.desc, x + 120, yy + 37, 12, 'rgba(200,220,255,0.7)', 'left', 600, 0.5);
    txt(`+${FEAT_REWARD} POINTS`, x + w - 60, yy + 28, 12, done ? 'rgba(255,215,90,0.6)' : '#7fe0ff', 'right', 700, 2);
  });
  const gy = y + 122 + FEATS.length * 52 + 26;
  txt('SHADOW GRADE BY DOMINANCE', x + 50, gy, 12, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  GRADES.forEach((g, i) => txt(`${g.toUpperCase()} ${GRADE_MIN[i]}+`, x + 50 + i * 165, gy + 26, 13, GRADE_COL[i], 'left', 700, 2));
  txt('Refight Ashfang with a cleaner kill to raise its shadow to a higher grade.', x + 50, gy + 54, 12, 'rgba(200,220,255,0.65)', 'left', 600, 0.5);
}

function drawControlsPanel(x, y, w, h) {
  panel(x, y, w, h, 'CONTROLS');
  const rows = [
    ['W A S D', 'Move'],
    ['LEFT CLICK', 'Light attack chain, up to four hits'],
    ['RIGHT CLICK', 'Smash finisher. More lights before it = a bigger finisher'],
    ['SPACE', 'Dash. Dodging at the last moment slows time and arms a counter'],
    ['Q', 'Umbral Rend: piercing ranged slash'],
    ['E', 'Alpha Lunge (unlocks when you break Ashfang\'s fang)'],
    ['F', 'Hold on a soul to raise it. Tap to order shadows to strike'],
    ['1', 'Potion (three per run)'],
    ['C / ESC', 'Status and level-up screen'],
  ];
  rows.forEach((r, i) => {
    const yy = y + 100 + i * 38;
    txt(r[0], x + 60, yy, 14, '#7fe0ff', 'left', 800, 3);
    txt(r[1], x + 230, yy, 13, 'rgba(215,232,255,0.9)', 'left', 600, 0.5);
  });
  txt('Red marks on the floor: get out. Gold glow: dodge it late for a big stagger.', x + 60, y + 100 + rows.length * 38 + 8, 13, '#ffd75a', 'left', 600, 0.5);
  const armed = drawControlsPanel.armed > G.time;
  if (btn(x + w - 230, y + h - 62, 180, 34, armed ? 'CLICK AGAIN TO ERASE' : 'RESET SAVE', { size: 11 })) {
    if (armed) { G.save = newSave(); writeSave(); drawControlsPanel.armed = 0; }
    else drawControlsPanel.armed = G.time + 3;
  }
}

function drawHub() {
  const s = G.save, t = G.time;
  const bg = ctx.createLinearGradient(0, 0, 0, VH);
  bg.addColorStop(0, '#04050c'); bg.addColorStop(1, '#0a0d1e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) {
    const x = (i * 137.5 + t * (6 + i % 5 * 3)) % VW, y = VH - ((i * 71.3 + t * (14 + i % 7 * 5)) % VH);
    glow(ctx, x, y, 3 + i % 4, i % 3 ? '#3f6cff' : '#8a6cff', 0.5);
  }
  ctx.restore();
  drawPortal(ctx, 250, 452, 104, '#3f8cff', t);
  ctx.drawImage(vignette, 0, 0);

  txt('GRAVECALLER', 60, 92, 44, '#ffffff', 'left', 800, 10);
  txt(`E-RANK HUNTER   LV ${s.level}${s.points > 0 ? '   ' + s.points + ' PTS' : ''}`, 62, 120, 13, s.points > 0 ? '#7fe0ff' : 'rgba(180,210,255,0.8)', 'left', 600, 4);

  const tabs = [['status', 'STATUS'], ['shadows', 'SHADOWS'], ['feats', 'MASTERY'], ['controls', 'CONTROLS']];
  tabs.forEach(([id, label], i) => {
    if (btn(60 + i * 98, 150, 92, 38, label, { size: 11, active: G.hubTab === id })) G.hubTab = id;
  });

  txt('ASHEN KENNEL', 250, 596, 16, '#cfeaff', 'center', 700, 6);
  txt('E-RANK GATE', 250, 616, 11, 'rgba(180,210,255,0.7)', 'center', 600, 4);
  if (btn(100, 634, 300, 52, 'ENTER GATE', { size: 18 })) { startRun(); return; }

  const px = 490, py = 70, pw = 740, ph = 590;
  if (G.hubTab === 'status') drawStatusPanel(px, py, pw, ph);
  else if (G.hubTab === 'shadows') drawShadowsPanel(px, py, pw, ph);
  else if (G.hubTab === 'feats') drawFeatsPanel(px, py, pw, ph);
  else drawControlsPanel(px, py, pw, ph);
}

window.addEventListener('load', boot);
