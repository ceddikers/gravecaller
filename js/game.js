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
  Crash.booted = true;
  try { bootGame(); } catch (e) { Crash.show(e); }
  if (Crash.early.length && !Crash.on) Crash.show(Crash.early[0], 'while loading');   // (a file that failed to load)
  // Every frame goes through Crash.guard, and the crash window takes over the screen while it's up (core/crash.js).
  const stepMode = /[?&]step\b/.test(location.search);
  let last = performance.now();
  const loop = now => {
    const rdt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (Crash.on) Crash.draw(); else Crash.guard(() => frame(rdt));
  };
  if (stepMode) setInterval(() => loop(performance.now()), 16);
  else { const raf = now => { loop(now); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  // A hidden tab or a covered window gets no animation frames, which would stop the game whenever he tabs out.
  // A worker's clock (which the browser doesn't hold back the way it does the page's own) keeps it going
  // meanwhile, without drawing; if even that is slowed, each tick catches up on up to a second.
  if (!stepMode) {
    const behind = () => {
      const now = performance.now();
      if (now - last < 200 || Crash.on) return;   // (frames are coming, or the game has stopped: nothing to do)
      let el = Math.min(1, (now - last) / 1000);
      last = now;
      while (el > 0.0005 && !Crash.on) { const d = Math.min(0.05, el); Crash.guard(() => frame(d, false)); el -= d; }
    };
    try {
      const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'], { type: 'text/javascript' })));
      w.onmessage = behind;
    } catch (e) { setInterval(behind, 50); }
  }
}

function bootGame() {
  canvas = document.getElementById('game');
  ctx = canvas.getContext('2d');
  Input.init(canvas);
  window.addEventListener('resize', resize);
  resize();
  G.save = loadSave();
  G.settings = loadSettings();
  // Sound wakes at once where the browser allows it; otherwise on the first key, click or tap anywhere.
  // Either way the music's samples start loading now, so it plays the moment sound is allowed.
  Sfx.init();
  Title.enter();
  if (G.saveNote) G.toast = { text: G.saveNote, t: 14 };   // (a save that couldn't be read: data/data.js loadSave)
  if (/[?&]run\b/.test(location.search)) startRun();
  if (/[?&]lab\b/.test(location.search)) { G.lab = { god: true }; if (/[?&]red\b/.test(location.search)) G.redStart = true; if (/lab=vael/.test(location.search)) G.gate = 'hall'; if (/lab=bell/.test(location.search)) G.gate = 'chapel'; if (/lab=matron/.test(location.search)) G.gate = 'silk'; if (/lab=thole/.test(location.search)) G.gate = 'stair'; if (/lab=chiyo/.test(location.search)) G.gate = 'garden'; if (/lab=serpent/.test(location.search)) G.gate = 'grove'; if (/lab=twins/.test(location.search)) G.gate = 'gallows'; if (/lab=demon/.test(location.search)) G.gate = 'moon'; if (/lab=mage/.test(location.search)) startExam('B'); else if (/lab=eschar/.test(location.search)) startExam('C'); else if (/lab=rourke/.test(location.search)) startExam('D'); else { startRun(); enterRoom(gateNow().rooms.length - 1); } }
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
  return !Loading.on && G.state === 'run' && G.sub !== 'status' && G.sub !== 'cine' && G.sub !== 'choose' && G.sub !== 'pause' && G.sub !== 'slate' && !Options.on && !Tut.on;
}

function frame(rdt, draw = true) {
  G.time += rdt;
  frameUpdate(rdt);
  let steps = 0;
  if (simRunning()) {
    simAcc += G.watch && G.watch.slow ? rdt * 0.3 : rdt;   // (slow time while watching a boss: ui/bestiary.js)
    while (simAcc >= STEP && steps < 8) { simStep(STEP); simAcc -= STEP; steps++; }
    if (steps >= 8) simAcc = 0;
  } else simAcc = 0;
  const alpha = clamp(simAcc / STEP, 0, 1);
  FX.update(G.state === 'bestiary' && Bestiary.slow ? rdt * 0.25 : rdt * wheelTime());
  if (G.state === 'run' && G.sub !== 'cine') updateCamera(rdt, alpha);
  if (draw) render(alpha);
  if (steps > 0 || !simRunning()) Input.endFrame();
}

// Real-time things: menus, pause, the Arise prompt and cinematic, banners.
function frameUpdate(rdt) {
  Gild.sync();   // (gilded memories' numbers: world/gild.js)
  if (G.toast) { G.toast.t -= rdt; if (G.toast.t <= 0) G.toast = null; }
  Fps.tick(rdt);
  Music.update();   // (the score follows wherever he is: core/music.js)
  if (Loading.step()) return;   // (a gate's loading card, then the gate: ui/loading.js)
  if (Options.on) { Options.update(rdt); return; }   // (the options menu stops everything under it: ui/options.js)
  if (Pause.on) { Pause.update(rdt); return; }       // (and so does the pause menu)
  if (Tut.step(rdt)) return;                         // (and a tutorial tip: ui/tutor.js)
  if (G.state === 'title') { Title.update(rdt); return; }
  if (G.state === 'opening') { Opening.update(rdt); return; }   // (a new game's first scene: ui/opening.js)
  if (G.state === 'bestiary') { Bestiary.update(rdt); return; }
  if (G.state === 'hub') { Hub.update(rdt); return; }
  if (G.state !== 'run') return;
  Stage.update(rdt);
  G.fade = Math.max(0, G.fade - rdt * 2.5);
  updateCommand(rdt);
  G.lvlBanner -= rdt;
  if (G.impact) { G.impact.t -= rdt; G.impact.rim -= rdt; if (G.impact.rim <= 0) G.impact = null; }
  // Escape: the pause menu (ui/options.js). The status key goes straight to the status screen, as it always has.
  const esc = Bind.menu('back'), stat = Bind.pressed('status');
  if (G.sub === 'play' && esc) { Bind.eatMenu('back'); Pause.open(); }
  else if (G.sub === 'play' && stat && !G.watch) G.sub = 'status';
  else if (G.sub === 'status' && (stat || esc)) { Bind.eatMenu('back'); if (Pause.from) Pause.open(); else G.sub = 'play'; }
  else if (G.sub === 'choose' && (stat || esc)) RunUI.close();
  else if (G.sub === 'slate') Slate.update();   // (the yard's slate: world/yard.js)
  else if (G.sub === 'arisePrompt') {
    if (Bind.toggles() && Bind.pressed('command')) Bind.latch.command = !Bind.latch.command;
    G.hold = Bind.holding('command') ? G.hold + rdt : Math.max(0, G.hold - rdt * 2);
    if (G.hold >= 1) { Bind.latch.command = false; startCine(); }
  } else if (G.sub === 'cine') updateCine(rdt);
  else if (G.sub === 'rollBreak') Roll.step(rdt);   // (between two fights of the Roll: world/roll.js)
}

function simStep(dt) {
  for (const e of [G.player, ...G.enemies, ...G.allies, ...G.phantoms, ...G.projectiles, ...G.corpses]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
  stepWorld(dt);
  if (G.sub === 'play') roomLogic(dt);
}

// Reads this step's controls and consumes the presses, so a second step in the same frame
// doesn't see them again.
// Every key is read through Bind (core/binds.js).
const FIGHT_ACTS = ['light', 'heavy', 'dash', 'potion', ...SKILL_ACTS];
function readCtrl() {
  const m = Input.mouse, B = Bind;
  // the controls window folds away with its key, or a click on it (which isn't an attack)
  const kb = G.keysBox, onBox = m.lp && kb && m.x >= kb.x && m.x <= kb.x + kb.w && m.y >= kb.y && m.y <= kb.y + kb.h;
  if (B.pressed('keys') || onBox) { if (onBox) { G.keysClick = true; m.lp = false; } toggleKeys(); B.eat('keys'); }
  if (!m.l) G.keysClick = false;   // (and holding that click down isn't a chain of light attacks)
  // with the wheel open he can only move: the mouse is picking a shadow
  if (G.wheel) { for (const a of FIGHT_ACTS) B.eat(a); m.lp = m.rp = false; }
  const held = B.down('light') && !G.wheel && !(G.keysClick && B.codes('light').includes('Mouse0'));
  const c = {
    mx: (B.down('right') ? 1 : 0) - (B.down('left') ? 1 : 0), my: (B.down('down') ? 1 : 0) - (B.down('up') ? 1 : 0),
    aim: G.mouseWorld, light: B.pressed('light'), lightHeld: held && G.settings.holdChain !== false, lightDown: held, smash: B.pressed('heavy'),
    dash: B.pressed('dash'), potion: B.pressed('potion'),
    held: SKILL_ACTS.map(a => B.down(a)),
  };
  SKILL_ACTS.forEach((a, i) => { c[SLOT_KEYS[i].toLowerCase()] = B.pressed(a); });
  for (const a of FIGHT_ACTS) B.eat(a);
  m.lp = m.rp = false;
  return c;
}

function stepWorld(dt) {
  const p = G.player;
  G.mouseWorld = G.wheel ? Cam.toGround(G.wheel.ox, G.wheel.oy) : Cam.toGround(Input.mouse.x, Input.mouse.y);
  p.readInput(G.sub === 'play' ? readCtrl() : { mx: 0, my: 0, aim: G.mouseWorld });
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  dt *= wheelTime();
  G.simTime += dt;
  G.slowT -= dt;
  const slow = G.slowT > 0;
  const edt = dt * (slow ? 0.25 : 1);
  p.update(dt * (slow ? 0.85 : 1));
  if (G.boss) Enrage.tick(G.boss, edt);
  for (const e of G.enemies) e.update((e.webT > G.simTime ? edt * e.webK : edt) * (e === G.boss ? Enrage.k(e) : 1));   // (slower on a web of his; faster when enraged: boss/enrage.js)
  if (G.boss && edt > 0) Path.bossClear(G.boss, edt);
  for (const a of G.allies) a.update(edt);
  Grave.step(dt);
  for (const q of G.decoys) q.update(dt);
  for (const q of G.phantoms) q.update(dt);
  for (const pr of G.projectiles) pr.update(dt);
  // (in a massacre, the oldest bodies of the crowd burn away sooner)
  G.corpses.forEach((c, i) => c.update((c.horde || c.temp) && i < G.corpses.length - 10 ? edt * 2.5 : edt));
  G.corpses = G.corpses.filter(c => !c.gone);
  if (G.room.water) Water.step(dt);
  if (G.room.web) Web.step(edt);
  if (G.room.things) {
    for (const q of G.room.things) q.update(edt);
    G.room.things = G.room.things.filter(q => !q.gone);
  }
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

  Run.step(dt);   // (what he carries this run: world/run.js)
  RedGate.step(dt);   // (a Red Gate's marked, and Marshals' crowns: world/red.js)

  // souls, fallen shadows, and holding F by them
  if (G.sub === 'play' && !G.lockInput && !p.dead) updateHolds(dt);

  G.enemies = G.enemies.filter(e => !e.dead);
  G.allies = G.allies.filter(a => !a.dead);
  G.decoys = G.decoys.filter(q => !q.dead);
  G.phantoms = G.phantoms.filter(q => !q.dead);
  G.projectiles = G.projectiles.filter(x => !x.dead);
  G.hazards = G.hazards.filter(h => h.life > 0);
  G.souls = G.souls.filter(s => s.life > 0);

  const b = G.boss;
  if (b) {
    if (b.z < 40 && !p.dead && b.state !== 'corpse') {
      const d = dist(p, b), min = b.r * 0.75 + p.r;
      if (d > 0 && d < min && !p.passing) {
        p.x += (p.x - b.x) / d * (min - d); p.y += (p.y - b.y) / d * (min - d);
      }
    }
    if (!['intro', 'dying', 'corpse'].includes(b.state) && !b.untimed && !p.dead) G.run.time += dt;
  }
}

function updateCamera(rdt, alpha) {
  const p = G.player, b = G.boss || (G.exam && G.exam.foe);
  const px = lerp(p.px === undefined ? p.x : p.px, p.x, alpha), py = lerp(p.py === undefined ? p.y : p.py, p.y, alpha);
  let tx, ty, z = BASE_ZOOM;
  const at = (x, y, up) => { tx = scrX(x, y); ty = scrY(x, y, up); };
  if (b && (b.state === 'intro' || b.gaze)) { const S = b.shot || { z: 1.15, k: 0.75, up: 70 }, f = S.at || b; at(lerp(px, f.x, S.k), lerp(py, f.y, S.k), S.up); z = BASE_ZOOM * S.z; }
  else if (G.sub === 'arisePrompt') { const q = G.results.odds ? -75 : 0; at(lerp(px, b.x, 0.6), lerp(py, b.y, 0.6), q); z = BASE_ZOOM * 1.1; }   // above the window
  else {
    // lead the camera a little toward the cursor
    const m = G.mouseWorld;
    at(px, py, 45);
    tx += clamp((scrX(m.x, m.y) - scrX(px, py)) * 0.14, -42, 42);
    ty += clamp((scrY(m.x, m.y) - scrY(px, py)) * 0.14, -28, 28);
  }
  Cam.update(rdt, tx, ty, z, G.room, G.sub === 'arisePrompt');
}

// ------------------------------------------------------------------ run flow

// at: which room he starts in. keep: what he still carries from this run (TRY AGAIN at the boss, or a run he left
// and has come back to: world/run.js). from: that saved run, to pick up where it was written
function startRun(at = 0, keep = null, from = null) {
  if (!keep && !G.trial && !G.watch && !G.again) Run.clear();   // (watching a boss, or fighting one again, leaves a run he left at the title alone)
  // (a Red run: chosen in the hub, or kept through TRY AGAIN, or the one he left: world/red.js)
  const red = !!(G.redStart || (keep && keep.red) || (from && from.red)) && !G.trial && !G.exam;
  G.redStart = false;
  G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false, ...Run.fresh(), ...(keep || {}), red };
  G.player = new Player();
  G.state = 'run'; G.sub = 'play';
  G.results = null; G.toast = null; G.trans = null; G.cine = null; G.lvlBanner = 0;
  Hub.leave();
  if (from) {
    const p = G.player;
    p.hp = clamp(from.hp || p.maxHp, 1, p.maxHp); p.hpLag = p.hp; p.mp = clamp(from.mp ?? p.maxMp, 0, p.maxMp); p.potions = clamp(from.potions ?? potionStart(), 0, potionCap());
    if (from.at === 'boss') enterRoom(gateNow().rooms.length - 1);
    else { G.run.owes = G.run.floorXp || 0; Floor.start(G.run.dseed, from.at); }
    return;
  }
  if (!at && floorOn()) Floor.start(!red && tutorRun() ? TUTOR_SEED : undefined, red || deepStart() ? 2 : 0);   // (a dungeon floor in place of the road, world/floor.js; a Red Gate is its third floor alone)
  else enterRoom(G.trial ? 1 : at);
}

function enterRoom(i) {
  const def = G.trial ? G.trial.def : G.exam ? examRoom(G.exam.id) : runRooms()[i], round = !!(def.boss || def.pit);
  G.room = { i, W: def.W, H: def.H, def, wave: -1, cleared: false, portal: null, blocks: def.blocks || NO_BLOCKS, arena: round ? buildPit(def.W, def.H) : buildArena(def.W, def.H, def.blocks || NO_BLOCKS) };
  G.enemies = []; G.allies = []; G.projectiles = []; G.hazards = []; G.souls = []; G.corpses = [];
  G.decoys = []; G.phantoms = []; G.pools = []; G.wheel = null; G.fKey = null;
  Grave.clear();
  G.tokens = 0; G.boss = null; G.hitstop = 0; G.slowT = 0; G.lockInput = false; G.impact = null;
  FX.clear(); Stage.reset();
  const p = G.player;
  G.room.things = [];
  if (def.water) G.room.water = Water.make();
  if (def.web !== undefined) G.room.web = Web.make();
  if (round) G.room.pit = true;
  if (def.boss) G.boss = BOSSES[bossOf(def)].place(G.room);
  // the hunter comes in at the near side of the room, the bottom of the screen
  if (round) { const s = pitPoint(Math.PI / 2, 170); p.place(s.x, s.y, -Math.PI / 2); }
  else p.place(def.W / 2, def.H - 150, -Math.PI / 2);
  if (def.web) Web.strew(def.web);
  p.px = p.x; p.py = p.y;
  Cam.snap(scrX(p.x, p.y), scrY(p.x, p.y, 45));
  G.fade = 1;
  // nobody comes into an exam with him
  if (G.exam && !def.boss) { G.room.cleared = true; setupMeasure(G.room); return; }
  // (into a promotion he brings one boss shadow only: his lead if it is one, else the first he has out)
  if (G.exam) { p.potions = 0; const sh = examShadow(G.save); if (sh) spawnWolf(sh.type, p.x - 90, p.y + 30, 'ally', sh.grade, sh); } else fielded(G.save).forEach((s, k) => {
    const side = k % 2 ? 1 : -1;
    spawnWolf(s.type, p.x + side * (80 + Math.floor(k / 2) * 70), p.y + 30, 'ally', s.grade, s);
  });
  if (!G.exam && !G.trial) Run.guestIn();
  if (def.boss) Run.save('boss');   // (he can close the game at its door, and die to it, without losing the run)
  if (def.boss) {
    G.enemies.push(G.boss);
    G.lockInput = true;
    Object.assign(G.run, { time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false, counters: 0, parts: 0, cages: 0, read: 0, parried: 0, clash: 0, belled: 0, stone: 0, reeled: 0, threads: 0, allCut: 0 });
    Sfx.intensity(true);
    RedGate.enter();
  } else {
    G.waveDelay = 0.9;
    Sfx.intensity(false);
    if (def.goal) setupGoal(G.room);
    if (def.goal === 'rest') { G.room.cleared = true; openDoors(G.room); }
  }
}

// sh: for a shadow, its entry in the save
function spawnWolf(type, x, y, team, grade, sh) {
  const w = makeMob(type, x, y, team, grade || 0);
  if (sh) bindShadow(w, sh);
  if (team === 'foe' && G.room && G.room.floor && isRed()) { w.maxHp *= RED.foeHp; w.hp = w.maxHp; w.dmg *= RED.foeDmg; }   // (a Red Gate's floor: a rank up)
  thinOut(w);
  (team === 'ally' ? G.allies : G.enemies).push(w);
  FX.ring(x, y, 10, 60 + w.r, team === 'ally' ? '#7a5cff' : '#ff4a3a', 0.5, 5);
  return w;
}

const SOUL_LIFE = 45;   // how long a flame waits for him, in seconds
// A type he already has still leaves flames: raising one feeds that shadow (see raiseSoul). marked: from a marked enemy.
function dropSoul(type, x, y, least = 0, marked = false) {
  const def = SHADOW_DEFS[type];
  if (!G.save.ariseUnlocked || !def || def.boss || G.state === 'bestiary') return;
  if (G.yard || G.again || G.watch) return;   // (nothing is earned in the yard, or fighting a boss again: world/yard.js, world/again.js)
  if (!G.trial && Math.random() > Math.max(least, mobDef(type).soul)) return;
  G.souls.push({ x, y, type, life: SOUL_LIFE, hold: 0, marked });
}

// The bodies standing with him, one entry for each body (a pack entry that's out as three is here three times).
const fielded = save => save.shadows.filter(s => s.deployed).flatMap(s => Array(bodiesOf(s)).fill(s));

// A flame of a type he has: it streaks into the nearest body of that shadow, or sinks into his own shadow if none is out,
// and that shadow takes its share of a level.
function feedSoul(soul, sh) {
  const s = G.save, p = G.player, was = sh.level, g = sh.grade, share = soulShare(soul.type, soul.marked);
  const n = share * shadowXpNeed(sh.level);
  feedXp(s, sh, n);
  const to = G.allies.filter(a => a.sh === sh && !a.dead).sort((a, b) => dist(a, soul) - dist(b, soul))[0] || p;
  for (let i = 0; i <= 12; i++) { const t = i / 12; FX.smoke(lerp(soul.x, to.x, t), lerp(soul.y, to.y, t), '#8a6cff', { z: 30 + Math.sin(t * Math.PI) * 50, spread: 4, up: 40, life: 0.35 + t * 0.4, size: 9 - t * 3 }); }
  FX.ring(to.x, to.y, 8, 70, '#b49cff', 0.4, 6);
  FX.text(to.x, to.y, `+${Math.round(share * 100)}% ${SHADOW_DEFS[sh.type].name.toUpperCase()}`, '#c8b4ff', 18, 110);
  if (sh.level > was || sh.grade > g) shadowRose(sh); else Sfx.play('soul');
  writeSave();
}

function raiseSoul(soul) {
  G.player.gesture('raise', 0.6);
  soul.life = 0;
  const have = G.save.shadows.find(x => x.type === soul.type);
  if (have) { feedSoul(soul, have); return; }
  const sh = { type: soul.type, grade: 0, deployed: false, level: 1, xp: 0 };
  G.save.shadows.push(sh);
  if (deployShadow(G.save, sh)) {
    spawnWolf(soul.type, soul.x, soul.y, 'ally', 0, sh);
  } else {
    G.toast = { text: `${SHADOW_DEFS[soul.type].name.toUpperCase()} STORED - IT NEEDS ${squadCost(G.save.shadows) + costOf(sh)} COMMAND`, t: 4 };
  }
  writeSave();
  Sfx.play('soul');
  FX.ring(soul.x, soul.y, 10, 120, '#8a6cff', 0.6, 8);
  for (let i = 0; i < 24; i++) FX.smoke(soul.x, soul.y, '#7a5cff', { spread: 30, up: 320, life: 1, size: 12 });
  FX.text(soul.x, soul.y, 'ARISE', '#b49cff', 28, 80);
}

function gainXp(n) {
  if (!n || G.trial || G.yard || G.again || G.watch || G.state === 'bestiary') return;
  const s = G.save, was = s.level;
  s.xp += n; G.run.xp += n;
  let up = false;
  while (s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; s.points += STATS.points; up = true; }
  if (up) {
    const p = G.player;
    p.recalc(); p.hp = p.maxHp; p.mp = p.maxMp;
    G.lvlBanner = 4.5;
    Sfx.play('levelup');
    FX.ring(p.x, p.y, 10, 240, '#5fd0ff', 0.8, 10);
    FX.burst(p.x, p.y, 30, '#5fd0ff', { speed: 300, up: 420, life: 1, size: 10 });
    FX.text(p.x, p.y, 'LEVEL UP', '#7fe0ff', 34, 140);
    for (const id in SKILLS) if (SKILLS[id].lvl > was && SKILLS[id].lvl <= s.level) learned(id, 'NEW SKILL');
  }
  shadowXp(n);
  writeSave();
}

// A new skill goes straight onto a free key.
function learned(id, head) {
  const key = equipNew(G.save, id);
  if (G.run) G.run.learned = id;   // (the first time, a tip explains where it came from: ui/tutor.js)
  G.toast = { text: `${head}: ${SKILLS[id].name.toUpperCase()}  ${key ? `[${key}]` : '-  EQUIP IT AT HOME'}`, t: 4.5 };
}

function onPlayerDeath() {
  G.sub = 'dead'; G.slowT = 1.2;
  RedGate.fell();   // (a Red boss: one of his three tries spent, world/red.js)
  Sfx.intensity(false);
}

function onBossDead() {
  const run = G.run, s = G.save, type = G.boss.type, B = BOSSES[type];
  const dom = calcDominance(run, type), earned = B.earned(run), red = !!run.red;
  const newFeats = [], asleep = !throneOpen(s);
  for (const f of featsOf(type)) {
    if (earned[f.id] && !s.feats[f.id]) { s.feats[f.id] = true; s.points += FEAT_REWARD; newFeats.push(f); }
  }
  const redFeats = red ? RedGate.feats(s, type, run) : [];
  newFeats.push(...redFeats);
  const firstKill = !B.record(s).clears;
  workDone();
  gainXp(Math.round(bossXp(type, firstKill) * (red ? RED.pay : 1)));
  if (red) { redWon(s, type, run.time); RedGate.payOut(s); } else B.won(s, run.time);   // (a Red kill: its own record, and what it held is his now)
  const kind = ariseKind(G.boss), owned = s.shadows.find(x => x.type === kind), prev = owned ? owned.grade : -1;   // (kind: the shadow it gives, boss/arise.js)
  const rise = B.noArise ? { odds: null, won: false } : settleArise(s, kind, dom), left = spoils(s, G.boss);   // decided now, and saved
  const grade = fightGrade(dom.total), gradeKeep = keepGrade(s, type, grade);   // (boss/grade.js)
  if (gradeKeep.more && G.player) G.player.recalc();
  G.results = { type, kind, grade, gradeKeep, dom, newFeats, red, titles: redFeats.map(f => f.title), time: run.time, xp: run.xp, firstKill, prev, spoils: [...left, ...runMats()], ...rise, mastered: newFeats.length > 0 && allFeats(s, type), woke: asleep && throneOpen(s) };
  Run.clear();   // the run is over: nothing of it waits for him now
  writeSave();
  Sfx.intensity(false);
  G.sub = rise.odds || rise.won ? 'arisePrompt' : 'results';
  G.hold = 0; G.lockInput = true;
}

// Boss lab (?lab): the boss room with the hunter unhurt, a move picker, acts and the move log.
function drawLab() {
  const b = G.boss;
  if (!b) return;
  const x = VW - 210, y = 120, B = BOSSES[b.type], step = B.lab.length > 20 ? 24 : 28, my = y + Math.ceil(B.lab.length / 2) * step + 8;
  slab(x - 10, y - 30, 210, my - y + 300);
  txt(`BOSS LAB   ACT ${b.act}`, x, y - 10, 11, '#cfeaff', 'left', 700, 1);
  B.lab.forEach((m, i) => {
    if (btn(x + (i % 2) * 96, y + Math.floor(i / 2) * step, 90, step - 2, m.toUpperCase().slice(0, 8), { size: 10 }) && ['idle', 'recover'].includes(b.state)) { b.queue = []; b.startMove(m); }
  });
  [1, 2, 3].forEach((a, i) => { if (btn(x + i * 64, my, 58, 26, 'ACT ' + a, { size: 10, active: b.act === a })) { b.act = a; b.setIdx = 0; b.queue = []; B.labAct(b, a); } });
  if (btn(x, my + 32, 186, 26, B.labCheck[0], { size: 10 }) && ['idle', 'recover'].includes(b.state)) B.labCheck[1](b);
  if (btn(x, my + 64, 186, 26, G.lab.god ? 'UNHURT: ON' : 'UNHURT: OFF', { size: 10 })) G.lab.god = !G.lab.god;
  b.log.slice(-6).forEach((l, i) => txt(`${l.t.toFixed(1)}s  ${l.m}`, x, my + 116 + i * 18, 11, 'rgba(200,225,255,0.8)', 'left', 600, 1));
  txt(`HP ${Math.round(b.hp)} / ${b.maxHp}`, x, my + 230, 11, '#ffd75a');
  txt(`ENRAGE ${b.enrage}`, x, my + 250, 11, '#ffd75a');
}

function roomLogic(dt) {
  if (G.yard) { Yard.logic(dt); return; }   // (the ring at home: world/yard.js)
  if (G.watch && G.boss && !G.boss.dead) G.boss.hp = G.boss.maxHp;   // (a boss being watched never falls: ui/bestiary.js)
  if (G.again) Again.step();                // (a boss fought again: world/again.js)
  if (G.room.floor) { Floor.logic(dt); return; }
  const r = G.room, p = G.player;
  if (!r.def.boss && !r.cleared) {
    const goal = r.goal;
    if (goal) goal.update(dt);
    if (p.dead) return;
    hordeStep();
    if (goal && !goal.waves) { if (goal.done) clearRoom(); } else if (G.enemies.length === 0) {
      if (r.wave < r.def.waves.length - 1) {
        G.waveDelay -= dt;
        if (G.waveDelay <= 0) { nextWave(); G.waveDelay = 1; }
      } else clearRoom();
    }
  }
  const door = G.trans ? null : doorAt(r, p);
  if (door) { G.trans = { t: 0, to: r.i + 1 }; if (door.def) G.run.rooms[r.i + 1] = door.def; }
  if (G.trans) {
    G.trans.t += dt;
    G.fade = Math.min(1, G.trans.t / 0.35);
    if (G.trans.t >= 0.4) { const to = G.trans.to; G.trans = null; if (G.trial) endTrial(); else enterRoom(to); }
  }
}

// ------------------------------------------------------------------ render

function render(alpha) {
  if (view.s * Math.min(VW, VH) < 1) return;   // opened in a hidden pane: no size yet, and drawing at size 0 is an error that would stop the loop for good
  sprFrame(G.enemies.length + G.allies.length + G.corpses.length);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.s, 0, 0, view.s, view.ox, view.oy);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VW, VH); ctx.clip();
  // (under the pause or options menu nothing takes the mouse: it is somewhere else while they're drawn)
  const under = () => { if (G.state === 'title') Title.draw(); else if (G.state === 'opening') Opening.draw(); else if (G.state === 'bestiary') Bestiary.draw(); else if (G.state === 'hub') Hub.draw(); else drawRun(alpha); };
  if (Loading.on) { Loading.draw(); uiEnd(); ctx.restore(); return; }   // (the loading card alone: ui/loading.js)
  if (Pause.on || Options.on || Tut.on) mouseAway(under); else under();
  uiStart();   // (most screens have already)
  // at home it sits low, out of the way of what he walks up to, and waits while a window is open
  const home = G.state === 'hub', ty = home ? VH - 132 : 150;
  if (G.toast && !(home && (Hub.win || GatePicker.on || Talk.on))) {
    ctx.globalAlpha = Math.min(1, G.toast.t);
    panel(VW / 2 - 330, ty, 660, 46);
    txt(G.toast.text, VW / 2, ty + 30, 15, '#cfeaff', 'center', 700, 2);
    ctx.globalAlpha = 1;
  }
  Tut.draw();
  if (Pause.on) { if (Options.on) mouseAway(() => Pause.draw()); else Pause.draw(); }
  if (Options.on) Options.draw();
  drawVersion();
  Fps.draw();
  drawTip();
  uiEnd();
  ctx.restore();
}

function mouseAway(fn) {
  const m = Input.mouse, keep = { x: m.x, y: m.y, l: m.l, r: m.r, lp: m.lp, rp: m.rp };
  Object.assign(m, { x: -9999, y: -9999, l: false, r: false, lp: false, rp: false });
  try { fn(); } finally { Object.assign(m, keep); }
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
  const list = [p, ...G.enemies, ...G.allies, ...G.decoys, ...G.phantoms].filter(e => !(hideBoss && e === b) && !e.absent && !e.hidden);
  const all = list.concat(G.corpses);
  if (r.carcass && !r.carcass.gone) all.push(r.carcass);
  if (r.things) all.push(...r.things);
  const { props } = roomArt(r);
  Light.build(r);
  for (const e of [...all, ...G.enemies, ...G.allies]) if (e.hidden || all.includes(e)) e.lit = { light: Light.at(e.x, e.y), rim: r.art.rim };

  // the sharp band of the tilt-shift follows the hunter
  const eye = G.state === 'bestiary' ? Bestiary.mon || { x: r.W / 2, y: r.H * 0.56 } : b && b.shot ? b : p, fy = VH / 2 + Cam.zoom * (scrY(eye.x, eye.y, 30) - Cam.y);
  Lens.focus = lerp(Lens.focus, clamp(fy, VH * (b && b.shot ? 0.2 : 0.36), VH * 0.68), 0.12);

  inScene(() => {
    drawRoomPix(ctx, r);
    if (r.web) Web.draw(ctx, r);

    // shadows: one thrown by the strongest light, and one underfoot
    for (const e of all) {
      const li = e.lit.light, st = e.rig && e.rig.spr, a = e.dead && e.fade !== undefined ? e.fade : 1;
      sprShadow(ctx, st, scrX(e.x, e.y), scrY(e.x, e.y), li.sx, li.sy, li.sh * a * (1 - Math.min(0.8, (e.z || 0) / 250)));
    }
    const under = [];
    for (const e of [...new Set([...all, ...G.enemies, ...G.allies])].filter(q => !q.thing && !(q.def && q.def.rooted) && (!q.hidden || q.def))) {
      const k = 1 - Math.min(0.6, (e.z || 0) / 400), rx = (e.isBoss ? e.r * 1.35 : e.r * 1.05) * k;
      under.push([e.x, e.y, rx, e.dead && e.fade !== undefined ? e.fade : 1]);
    }
    drawUnderfoot(ctx, under);
    if (r.water) Water.drawUnder(ctx, r, all);

    Light.apply(ctx);
    if (r.water) Water.drawStreaks(ctx, r);
    drawRoomFires(ctx, r);
    if (r.pit) for (const c of r.cages) c.drawEyes(ctx);

    if (G.exam) drawExamSeals(ctx);
    if (r.goal && r.goal.ground) r.goal.ground(ctx);
    if (r.floor) FloorArt.ground(ctx, r);
    FX.drawGround(ctx);   // solid pixels, so it goes under everything that can hurt: burning floor, then warnings

    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const h of G.hazards) {
      const a = Math.min(1, h.life) * (0.28 + Math.sin(G.time * 12 + h.x) * 0.06);
      onGround(ctx, h.x, h.y, () => glow(ctx, 0, 0, h.r * 1.7, '#ff5a1a', a));
    }
    ctx.restore();
    drawBurning(ctx, G.hazards);
    drawFoePools(ctx, list.filter(e => e !== p && e.team !== 'ally' && e.state !== 'intro' && !e.noPool).map(e => [e.x, e.y, e.r * (e.isBoss ? 1.9 : 2.1), e.isBoss ? '#ff5a2a' : '#ff3a2a']));

    if (r.goal && r.goal.marks) r.goal.marks(ctx);
    for (const d of r.doors || []) { drawPortal(ctx, scrX(d.x, d.y), scrY(d.x, d.y, 58), 62, roadNow().glow, G.time); drawSign(ctx, d); }
    if (r.portal) drawPortal(ctx, scrX(r.portal.x, r.portal.y), scrY(r.portal.x, r.portal.y, 58), 62, r.portal.glow || gateNow().glow || '#4a9cff', G.time);

    for (const e of G.corpses) if (e.kit && e.kit.ground) e.kit.ground(e, ctx);
    for (const e of [...list, ...G.enemies.filter(q => q.hidden), ...G.allies.filter(q => q.hidden)]) e.drawGround(ctx);
    for (const pr of G.projectiles) if (pr.drawMark) pr.drawMark(ctx);

    for (const q of G.pools) drawShadePool(ctx, q, clamp(q.t / REFORM.time, 0, 1), q.hold / REFORM.hold);
    if (G.wheel && G.wheel.target && !G.wheel.target.dead) drawSigMark(ctx, G.wheel.target);

    for (const s of G.souls) {
      if (Math.random() < 0.3) FX.smoke(s.x, s.y, '#6a4cff', { z: 30, size: 7, spread: 8 });
      drawSoul(ctx, s, dist(p, s) < 90 && s.hold > 0 ? s.hold / 0.6 : 0);
    }

    FX.drawGhosts(ctx);
    const items = all.concat(props), fires = torchList(r);
    items.sort((a, c) => depthOf(a) - depthOf(c));
    for (const e of items) {
      if (!e.st) { e.draw(ctx, alpha); if (r.water && r.water.level > 0.04) Water.drawOver(ctx, e); continue; }
      if (e.flat && (Math.abs(e.x - Cam.x) > VW / 2 / Cam.zoom + 90 || Math.abs(scrY(0, e.y) - Cam.y) > VH / 2 / Cam.zoom + 90)) continue;
      const li = Light.at(e.x, e.y + 20);
      if (e.flat) { sprDraw(ctx, e.st, scrX(e.x, e.y), scrY(e.x, e.y), { shade: li.shade }); continue; }
      sprDraw(ctx, e.st, scrX(e.x, e.y), scrY(e.x, e.y, e.z), { shade: li.shade, rimL: li.L, rimR: li.R });
      if (e.camp) drawCampFlames(ctx, fires[e.fire], fires[e.fire].flame || r.art.flame);
      else if (e.fire !== undefined) { const t = fires[e.fire]; pixFlame(ctx, t.x, t.y, t.z, t.lit, t.flame || r.art.flame, e.fire * 3.7, true); }
    }
    if (r.art.petals) drawLoosePetals(ctx, r.art.petals);
    if (r.goal && r.goal.over) r.goal.over(ctx);
    RedGate.over(ctx);
    Lens.chunky(g => { FX.drawFlames(g); if (!p.absent) p.drawFront(g); FX.drawSlashes(g, G.settings.style); });
    for (const pr of G.projectiles) pr.draw(ctx);
    drawAir(ctx, r);
    drawAimedPart(ctx);
    FX.draw(ctx);
    if (!p.absent) { p.drawBond(ctx); p.drawExposed(ctx); p.drawStepMark(ctx); }
    drawMotes(ctx, r);
  }, b && b.lens ? b.lens() : r.art.lens);   // (a boss can grade the picture for a moment: Vorn's Time Stop greys it)

}

// Words that belong to things in the world. Call it after uiStart.
function drawWorldText() {
  const r = G.room, p = G.player;
  withCam(() => {
    if (r.floor) Floor.words();
    if (r.portal) txt(G.trial ? 'LEAVE' : 'ENTER', scrX(r.portal.x, r.portal.y), scrY(r.portal.x, r.portal.y) + 34, 13, '#d4ecff', 'center', 700, 4, 'line');
    // what is through each door, and what it pays
    for (const d of r.doors || []) {
      const x = scrX(d.x, d.y), y = scrY(d.x, d.y) + 34, g = GOALS[d.def.goal], pay = REWARDS[d.def.reward];
      txt(g.name, x, y, 13, '#ffffff', 'center', 700, 2, 'line');
      txt(g.say, x, y + 18, 11, '#b8ccec', 'center', 600, 0, 'line');
      txt(pay ? pay.say : 'NO XP', x, y + 38, 12, pay ? pay.color : '#8a9abc', 'center', 700, 2, 'line');
    }
    if (!G.wheel) for (const q of r.gifts || []) if (!q.used && dist(p, q) < 90) {
      txt(`${Bind.holdWord()} [${Bind.label('command')}]  ${GIFTS[q.id].name}`, scrX(q.x, q.y), scrY(q.x, q.y, 146), 13, GIFT_LIGHT[q.id], 'center', 700, 2, 'line');
      txt(GIFTS[q.id].say(r), scrX(q.x, q.y), scrY(q.x, q.y, 126), 11, '#e4ecff', 'center', 600, 0, 'line');
    }
    Run.words();
    if (!G.wheel) for (const s of G.souls) {
      if (dist(p, s) < 90) txt(`${Bind.holdWord()} [${Bind.label('command')}]  ARISE`, scrX(s.x, s.y), scrY(s.x, s.y, 78), 13, '#d8ccff', 'center', 700, 2, 'line');
    }
    if (!G.wheel) for (const q of G.pools) if (dist(p, q) < 90) txt(`${Bind.holdWord()} [${Bind.label('command')}]  RE-FORM  ${REFORM.cost} MP`, scrX(q.x, q.y), scrY(q.x, q.y, 70), 13, p.mp >= REFORM.cost ? '#d8ccff' : '#8a86a4', 'center', 700, 1, 'line');
    FX.drawTexts(ctx);
  });
}

function drawRun(alpha) {
  const ents = [G.player, ...G.enemies, ...G.allies, ...G.phantoms, ...G.projectiles, ...G.corpses];
  interpOn(ents, alpha);
  drawWorld(alpha);
  // impact frame: the struck body alone, pure white, on a darkened screen
  const imp = G.impact;
  // (IMPACT FLASHES: SOFT keeps the darkening, lighter, and leaves the body its own colours)
  const soft = G.settings.flashes === 'soft';
  if (imp && imp.t > 0 && imp.target && !imp.target.dead) {
    ctx.fillStyle = soft ? 'rgba(0,0,6,0.25)' : 'rgba(0,0,6,0.6)'; ctx.fillRect(0, 0, VW, VH);
    if (!soft) withCam(() => { const t = imp.target, f = t.flash; t.flash = 1; t.draw(ctx, alpha); t.flash = f; });
  }
  interpOff(ents);

  const p = G.player;
  if (G.slowT > 0 && G.sub === 'play') { ctx.fillStyle = 'rgba(40,120,255,0.10)'; ctx.fillRect(0, 0, VW, VH); }
  // hurt: a light red over everything (the red mostly at the edges, below, so the next blow can still be seen)
  if (p.hurtFlash > 0) { ctx.fillStyle = `rgba(255,30,20,${p.hurtFlash * 0.3})`; ctx.fillRect(0, 0, VW, VH); }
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
  if (p.hurtFlash > 0 && G.sub === 'play') edgeFade('#e0281e', 0.35, 0.9, (soft ? 0.4 : 0.7) * (p.hurtK || 1) * Math.ceil(clamp(p.hurtFlash / 0.25, 0, 1) * 4) / 4);
  if (imp && imp.rim > 0) edgeFade('#b8d2ff', 0.45, 0.95, (G.settings.flashes === 'soft' ? 0.2 : 0.55) * Math.ceil(clamp(imp.rim / 0.12, 0, 1) * 4) / 4);
  if (Stage.lb > 0.01) letterbox(74 * Stage.lb);
  if (G.sub === 'cine') drawCine();
  else if (!['results', 'dead', 'passed', 'rollBreak'].includes(G.sub)) drawHud();
  if (G.watch) drawWatch(); else if (G.lab) drawLab();

  const b = G.boss;
  if (b && b.state === 'intro') drawBossIntro(b);

  if (G.sub === 'status') {
    box(0, 0, VW, VH, 'rgba(0,0,0,0.6)');
    drawStatusPanel(270, 80, 740, 540);
    RunUI.status(1020, 80, 244, 540);
    if (G.trial && btn(VW / 2 - 120, 678, 240, 32, 'LEAVE TRIAL', { size: 12 })) { endTrial(); return; }
    if (G.exam && btn(VW / 2 - 120, 678, 240, 32, EXAMS[G.exam.id].leave || (EXAMS[G.exam.id].boss ? 'LEAVE THE FIELD' : 'LEAVE THE EXAM'), { size: 12 })) { endExam(); return; }
    txt(`${Bind.label('status')} / ESC  -  ${Pause.from ? 'BACK' : 'RESUME'}`, VW / 2, 638, 14, '#dcecff', 'center', 700, 3, 'line');
  }

  if (G.sub === 'slate') Slate.draw();
  if (G.sub === 'arisePrompt') drawArisePrompt();
  if (G.wheel) drawWheel();
  if (G.sub === 'choose') RunUI.draw();
  if (G.sub === 'results') drawResults();
  if (G.sub === 'rollBreak') drawRollBreak();
  if (G.sub === 'dead') drawDead();
  if (G.sub === 'passed') drawExamPassed();

  if (G.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${G.fade})`);
}

window.addEventListener('load', boot);
