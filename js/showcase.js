'use strict';
// Showcase: the player rig on a stage, driven by scripted clips, drawn in both art styles side by
// side. Slow motion, pause, step, a scrubber over the last three seconds, onion skin, and toggles
// for smoothing and effects so before and after can be compared.

const view = { s: 1, ox: 0, oy: 0 };
function onPlayerDeath() {}

const SC = { clip: 'chain', speed: 1, paused: false, step: false, t: 0, hist: [], onionT: 0, acc: 0 };
const CENTER = { x: 2000, y: 2000 };
const OPT = { smooth: true, fx: true, onion: false };
const ZOOM = +(new URLSearchParams(location.search).get('zoom') || 1);

// The training post's pixels, worked out once: [x, height, tone]. Tones: 0 outline, 1-3 wood, 4-6
// sacking, 7 rope, light to dark.
function dummyArt() {
  const tone = (x, h) => {
    const head = Math.hypot(x, (h - 47) * 1.05) / 6, sack = Math.hypot(x / 9, (h - 27) / 14);
    if (head < 1) return h === 42 || h === 43 ? 7 : (x + 2 * (48 - h)) < -4 ? 4 : x > 2 ? 6 : 5;
    if (h === 41 && Math.abs(x) < 4) return 7;
    if (sack < 1) return Math.abs(h - 27 - x * 0.45) < 0.8 || Math.abs(h - 22 + x * 0.3) < 0.6 ? 7 : x < -4 + (27 - h) * 0.15 ? 4 : x > 4 - hash2(x, h) * 2 ? 6 : 5;
    if (h >= 33 && h <= 36 && Math.abs(x) <= 14) return h === 36 ? 1 : h === 33 ? 3 : hash2(x >> 2, h, 2) > 0.7 ? 3 : 2;
    if (h >= 0 && h < 48 && Math.abs(x) <= 2) return x === -2 ? 1 : x === 2 ? 3 : hash2(x, h >> 2, 4) > 0.7 ? 3 : 2;
    return -1;
  }, px = [];
  for (let h = -1; h < 56; h++) for (let x = -16; x <= 16; x++) {
    const t = tone(x, h);
    if (t > 0) px.push([x, h, t]);
    else if (tone(x - 1, h) > 0 || tone(x + 1, h) > 0 || tone(x, h - 1) > 0 || tone(x, h + 1) > 0) px.push([x, h, 0]);
  }
  return px;
}

// A training post to hit, so hit-stop, stars and smears show.
class Dummy {
  constructor(x, y) { this.x = x; this.y = y; this.z = 0; this.r = 22; this.team = 'foe'; this.flash = 0; this.wob = 0; this.wang = 0; this.dead = false; this.ang = Math.PI; }
  takeHit(dmg, src, o) { this.flash = 0.1; this.wob = 1; this.wang = o.ang || 0; return 'hit'; }
  update(dt) { this.flash -= dt; this.wob *= Math.exp(-5 * dt); }
  draw(ctx) {
    const lean = Math.cos(this.wang) * this.wob * 0.35 + Math.sin(G.simTime * 28) * this.wob * 0.08;
    this.art = this.art || dummyArt();
    const L = PixLayer.begin(ctx), X = Math.round(this.x * ART_S), Y = Math.round(this.y * TILT * ART_S), C = ['#140c14', '#8a6a48', '#5c4430', '#3a2a24', '#c8ac78', '#96805a', '#5f4f40', '#2c2020'].map(c => packRGB(...hexRGB(this.flash > 0 ? '#ffffff' : c)));
    L.oval(X, Y, 14, 5, packRGB(5, 3, 12, 115));
    // it leans a whole row of pixels at a time
    for (const [x, h, t] of this.art) L.dot(X + x + Math.round(Math.sin(lean) * h), Y - Math.round(Math.cos(lean) * h), C[t]);
    L.end();
  }
}

G.save = { ...newSave(), level: 9, clears: 1, loadout: ['rend', 'shade', 'vital', 'cyclone'] };
G.settings = loadSettings();
G.room = { W: 4000, H: 4000 };
G.enemies = []; G.allies = []; G.projectiles = []; G.hazards = []; G.souls = [];
G.run = { xp: 0, time: 0, hits: 0, potions: 0, perfects: 0, staggers: 0, fang: false };
const dummy = new Dummy(CENTER.x + 130, CENTER.y - 20);
G.enemies.push(dummy);
const P = new Player();
G.player = P;

// ---------------------------------------------------------------- clips

const toward = (from, to) => { const d = Math.hypot(to.x - from.x, to.y - from.y) || 1; return { mx: (to.x - from.x) / d, my: (to.y - from.y) / d }; };
const atDummy = () => ({ x: dummy.x, y: dummy.y });
const circle = (t, r, w) => ({ x: CENTER.x + Math.cos(t * w) * r, y: CENTER.y + Math.sin(t * w) * r });
const finisher = (n, label) => ({
  label, cycle: 2.6, place: true, events: [...Array(n)].map((_, i) => [0.15 + i * 0.19, 'light']).concat([[0.15 + n * 0.19 + 0.02, 'smash']]),
});

const CLIPS = {
  idle: { label: 'Idle', hold: () => ({ aim: { x: P.x + 200, y: P.y + 80 } }) },
  turn: { label: 'Turn in place', hold: t => ({ aim: { x: P.x + Math.cos(t * 1.3) * 200, y: P.y + Math.sin(t * 1.3) * 200 } }) },
  walk: { label: 'Run circle', hold: t => { const g = circle(t + 0.25, 230, 1.1); const m = toward(P, g); return { ...m, aim: { x: P.x + m.mx * 100, y: P.y + m.my * 100 } }; } },
  stop: {
    label: 'Run and stop', cycle: 4,
    hold: (t, c) => {
      const dir = c < 2 ? 1 : -1, running = (c % 2) < 0.8;
      return { mx: running ? dir : 0, my: 0, aim: { x: P.x + dir * 200, y: P.y + 20 } };
    },
  },
  move: { label: 'Walk and attack', hold: t => { const g = circle(t + 0.25, 150, 0.8); return { ...toward(P, g), aim: atDummy(), lightHeld: true }; } },
  chain: { label: 'Light attacks', cycle: 2, place: true, events: [[0.15, 'light'], [0.34, 'light'], [0.53, 'light'], [0.74, 'light']] },
  heavy: finisher(0, 'Heavy Cut'),
  rising: finisher(1, 'Rising Fang'),
  reap: finisher(2, 'Crescent Reap'),
  grave: finisher(3, 'Gravebreaker'),
  grave4: finisher(4, 'True Gravebreaker'),
  dash: {
    label: 'Dash', cycle: 2.4,
    hold: (t, c) => ({ mx: c < 1.2 ? -1 : 1, my: 0, aim: { x: P.x + (c < 1.2 ? -200 : 200), y: P.y } }),
    events: [[0.2, 'dash'], [1.4, 'dash']],
    release: [[0.24, 1.5]],
  },
  rend: { label: 'Umbral Rend', cycle: 2, place: true, events: [[0.2, 'q']] },
  shade: { label: 'Shade Step', cycle: 3, place: true, hold: (t, c) => ({ aim: { x: CENTER.x + 220, y: CENTER.y + 150 } }), events: [[0.3, 'e']] },
  vital: { label: 'Vital Thrust', cycle: 2, place: true, events: [[0.2, 'r']] },
  cyclone: { label: 'Cyclone Cut', cycle: 3, place: true, hold: () => ({ mx: 0.6, my: 0 }), events: [[0.3, 't']] },
  riposte: { label: 'Riposte', cycle: 2, place: true, arm: 0.3, events: [[0.36, 'light']] },
};

function selectClip(k) {
  SC.clip = k; SC.t = 0; SC.hist = []; G.hitstop = 0;
  FX.clear(); G.decoys = []; G.phantoms = [];
  P.place(CENTER.x - 40, CENTER.y + 30, 0);
  P.buf = null; P.pips = 0;
  for (const b of document.querySelectorAll('#clips button')) b.classList.toggle('on', b.dataset.k === k);
}

function simStep(dt) {
  const c = CLIPS[SC.clip];
  const pt = c.cycle ? SC.t % c.cycle : SC.t;
  SC.t += dt;
  const ct = c.cycle ? SC.t % c.cycle : SC.t;
  if (c.place && ct < pt) P.place(CENTER.x - 40, CENTER.y + 30, 0);
  const base = c.hold ? c.hold(SC.t, ct) : {};
  // dash clips steer only while the dash is fresh, then let go so the skid shows
  let mx = base.mx || 0, my = base.my || 0;
  if (SC.clip === 'dash' && !((ct > 0.18 && ct < 0.3) || (ct > 1.38 && ct < 1.5))) { mx = 0; my = 0; }
  const ctrl = { mx, my, aim: base.aim || atDummy(), lightHeld: !!base.lightHeld };
  for (const [at, key] of c.events || []) {
    const fired = ct >= pt ? (at > pt && at <= ct) : (at > pt || at <= ct);
    if (fired) ctrl[key] = true;
  }
  if (c.arm && pt < c.arm && ct >= c.arm) { P.stepTo = dummy; P.stepT = RIPOSTE.window; }
  P.mp = P.maxMp; for (const id in P.cd) P.cd[id] = 0;
  P.readInput(ctrl);
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  G.simTime += dt;
  P.update(dt);
  dummy.update(dt);
  for (const pr of G.projectiles) pr.update(dt);
  for (const q of G.decoys) q.update(dt);
  G.projectiles = G.projectiles.filter(x => !x.dead);
  G.decoys = G.decoys.filter(q => !q.dead);
  if (dist(P, CENTER) > 700) P.place(CENTER.x, CENTER.y, 0);
  SC.hist.push({ J: P.rig.J, smear: P.smear.slice(), t: G.simTime });
  if (SC.hist.length > 360) SC.hist.shift();
  SC.onionT -= dt;
  if (SC.onionT <= 0) { SC.onionT = 0.07; SC.wantOnion = true; }
}

// ---------------------------------------------------------------- drawing

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let dpr = 1;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function drawStage(fx, fy) {
  const u = 1 / ART_S, light = ditherArt('stage', 546, 338, '#2c2a3c', (x, y) => 1 - Math.hypot(x - 273, (y - 169) / TILT) / 273);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(light, (Math.round(fx * ART_S) - 273) * u, (Math.round(fy * TILT * ART_S) - 169) * u, 546 * u, 338 * u);
  // a ground grid fixed to the world so movement reads
  ctx.fillStyle = 'rgba(140,150,190,0.1)';
  const step = 60, x0 = Math.floor((fx - 500) / step) * step, y0 = Math.floor((fy - 500) / step) * step;
  for (let x = x0; x < fx + 500; x += step) ctx.fillRect(Math.round(x * ART_S) * u, (fy - 500) * TILT, u, 1000 * TILT);
  for (let y = y0; y < fy + 500; y += step) ctx.fillRect(fx - 500, Math.round(y * TILT * ART_S) * u, 1000, u);
}

function render(alpha) {
  const W = canvas.width, H = canvas.height, top = Math.round(document.getElementById('bar').offsetHeight * dpr);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05070f'; ctx.fillRect(0, 0, W, H);

  const scrubbing = SC.paused && SC.scrubIdx !== undefined && SC.hist[SC.scrubIdx];
  const frame = scrubbing ? SC.hist[SC.scrubIdx] : null;
  const J = frame ? frame.J : P.rig.lerpJ(alpha);
  if (!J) return;
  const smear = frame ? frame.smear : P.smear, now = frame ? frame.t : G.simTime;
  const fxX = J.root.x, fxY = J.root.y;

  const paneW = W / 2, paneH = H - top;
  const zoom = Math.min(paneW / 460, paneH / 330) * ZOOM;
  const ghostNow = P.rig.wantGhost && OPT.fx && !frame;
  const onionNow = SC.wantOnion && OPT.onion && !frame;
  ['A', 'B'].forEach((style, i) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(i * paneW, top, paneW, paneH); ctx.clip();
    const z = zoom * (1 + Cam.pz);
    ctx.translate(i * paneW + paneW / 2 + Cam.ox * zoom, top + paneH * 0.66 + Cam.oy * zoom);
    ctx.scale(z, z);
    ctx.translate(-fxX, -fxY * TILT + 20);
    drawStage(fxX, fxY);
    if (OPT.fx) FX.drawGround(ctx);
    drawUnderfoot(ctx, [[J.root.x, J.root.y, 19, 1]]);
    if (OPT.onion) FX.drawGhosts(ctx, 'onion' + style);
    if (OPT.fx) FX.drawGhosts(ctx, style);
    for (const q of G.decoys) q.draw(ctx);
    const playerFirst = dummy.y > J.root.y;
    if (!playerFirst) dummy.draw(ctx);
    const pix = { rig: frame ? null : P.rig, act: P.state !== 'move', fresh: true, mem: (SC.mem = SC.mem || {})[style] = (SC.mem || {})[style] || {} };
    renderBiped(ctx, J, style, { ...pix, ghost: ghostNow, ghostTag: style });
    if (onionNow) renderBiped(ctx, J, style, { ...pix, alpha: 0, ghost: true, ghostTag: 'onion' + style, ghostColor: 'rgba(150,160,190,1)', ghostLife: 0.42 });
    if (playerFirst) dummy.draw(ctx);
    if (OPT.fx) { drawSmear(ctx, smear, style, now); FX.drawSlashes(ctx, style); for (const pr of G.projectiles) pr.draw(ctx); FX.draw(ctx); }
    ctx.restore();

    const used = G.settings.style === style ? '   (used in game)' : '', T = textArt(`${style}. ${STYLES[style].name}${used}`, FONT_S, 1, 0, '#d6e6ff', 'line'), k = Math.max(1, Math.round(2 * dpr));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(T.c, Math.round(i * paneW) + 12 * k / 2, top + 10 * k / 2, T.c.width * k, T.c.height * k);
  });
  if (!frame) { P.rig.wantGhost = false; SC.wantOnion = false; }
  ctx.fillStyle = '#1a2a50'; ctx.fillRect(Math.round(paneW) - 1, top, 2, H - top);

  const ph = P.state === 'attack' ? `${P.atk.id} ${P.phase()}` : P.state;
  pixLabel(document.getElementById('tag'), `${CLIPS[SC.clip].label}  ·  state: ${ph}  ·  pips: ${P.pips}  ·  speed ×${SC.speed}${SC.paused ? '  ·  paused' : ''}`, '#8aa0c8');
}

// ---------------------------------------------------------------- loop and controls

let last = performance.now();
function loop(now) {
  const rdt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  G.time += rdt;
  if (!SC.paused || SC.step) {
    SC.acc += SC.step ? STEP : rdt * SC.speed;
    SC.step = false;
    while (SC.acc >= STEP) { simStep(STEP); SC.acc -= STEP; }
    FX.update(SC.paused ? STEP : rdt * SC.speed);
    Cam.update(rdt * SC.speed, 0, 0, BASE_ZOOM, null);
  }
  render(clamp(SC.acc / STEP, 0, 1));
  if (!STEP_MODE) requestAnimationFrame(loop);
}
// ?step: drive the loop from a timer, for automated checks in a hidden browser pane
const STEP_MODE = /[?&]step\b/.test(location.search);

// Writes on the page in the game's own letters. The words stay in aria-label, for screen readers.
function pixLabel(el, text, color = '#dcecff') {
  if (el.dataset.text === text) return;
  el.dataset.text = text;
  el.setAttribute('aria-label', text);
  let c = el.querySelector('canvas');
  if (!c) { el.textContent = ''; c = document.createElement('canvas'); c.className = 'pix'; el.appendChild(c); }
  const T = textArt(text, FONT_S, 1, 0, color);
  c.width = T.c.width; c.height = T.c.height;
  c.style.width = T.c.width * 2 + 'px';
  c.getContext('2d').drawImage(T.c, 0, 0);
}

function setupUI() {
  for (const e of document.querySelectorAll('[data-pix]')) pixLabel(e, e.textContent.trim().replace(/^./, ch => ch.toUpperCase()), e.tagName === 'SPAN' ? '#8aa0c8' : e.tagName === 'A' ? '#7fc4ff' : '#dcecff');
  const clips = document.getElementById('clips');
  for (const k in CLIPS) {
    const b = document.createElement('button');
    pixLabel(b, CLIPS[k].label); b.dataset.k = k;
    b.onclick = () => selectClip(k);
    clips.appendChild(b);
  }
  const speeds = document.getElementById('speeds');
  for (const s of [1, 0.5, 0.25, 0.1]) {
    const b = document.createElement('button');
    pixLabel(b, '×' + s); b.dataset.s = s;
    b.onclick = () => { SC.speed = s; for (const x of speeds.querySelectorAll('button')) x.classList.toggle('on', +x.dataset.s === s); };
    if (s === 1) b.classList.add('on');
    speeds.appendChild(b);
  }
  const styles = document.getElementById('styles');
  const markStyle = () => { for (const x of styles.querySelectorAll('button')) x.classList.toggle('on', x.dataset.k === G.settings.style); };
  for (const k of ['A', 'B']) {
    const b = document.createElement('button');
    pixLabel(b, `${k}. ${STYLES[k].name}`); b.dataset.k = k;
    b.onclick = () => { G.settings.style = k; writeSettings(); markStyle(); };
    styles.appendChild(b);
  }
  markStyle();
  const scrub = document.getElementById('scrub');
  const pause = document.getElementById('pause');
  pause.onclick = () => {
    SC.paused = !SC.paused;
    pixLabel(pause, SC.paused ? 'Play' : 'Pause');
    scrub.disabled = !SC.paused;
    scrub.value = 1000; SC.scrubIdx = SC.hist.length - 1;
  };
  document.getElementById('step').onclick = () => { if (!SC.paused) document.getElementById('pause').click(); SC.step = true; SC.scrubIdx = undefined; scrub.value = 1000; };
  scrub.oninput = () => { SC.scrubIdx = Math.round(scrub.value / 1000 * (SC.hist.length - 1)); };
  document.getElementById('optSmooth').onchange = e => { OPT.smooth = e.target.checked; P.rig.snap = !OPT.smooth; };
  document.getElementById('optFx').onchange = e => { OPT.fx = e.target.checked; };
  document.getElementById('optOnion').onchange = e => { OPT.onion = e.target.checked; };
  window.addEventListener('pointerdown', () => Sfx.init());
}

setupUI();
pixLabel(document.getElementById('ver'), `v${GAME_VERSION}  ·  ${BUILD_NAME}`, '#8aa0c8');
selectClip(new URLSearchParams(location.search).get('clip') || 'chain');
if (STEP_MODE) setInterval(() => loop(performance.now()), 16);
else requestAnimationFrame(loop);
