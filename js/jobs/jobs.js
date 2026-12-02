'use strict';
// The two jobs (docs/plan/07). After Eschar (the C-rank promotion) the hunter chooses a path: the Gloamblade or the
// Mourncaller. The choice is kept in the save (s.job). Changing it later costs Grave Salt, in the hub; talents stay.
// The looks are in jobs/look.js, the combos in jobs/moves.js, each crafted weapon's four-light heavy attack in
// jobs/finishers.js, the skills and the talents that change attacks in jobs/abilities.js. This file puts them to work.

const JOB_INFO = {
  gloam: { name: 'GLOAMBLADE', line: 'The blade, and the arm the shadows took.', tags: 'SWORD  -  SHADOW ARM  -  BLACK FIRE' },
  mourn: { name: 'MOURNCALLER', line: 'The scythe, and the dead who fight beside him.', tags: 'SCYTHE  -  SHADOWS  -  GRAVE THREADS' },
};
const JOB_SWITCH = { salt: 400 };    // the heavy price of walking the other path
const jobOpen = s => !!s && (s.rank || 0) >= 2;
const jobOf = s => (s && (s.job === 'gloam' || s.job === 'mourn') ? s.job : null);

// ---------------------------------------------------------------- which job is in use
let jobInUse;
function jobFxClear() { JobFX.list = []; JobFX.fires = []; JobFX.puffs = []; JobFX.thorns = []; JOB.threads.clear(); JOB.motes = 0; }
function jobSync() {
  const j = jobOf(G.save);
  if (j === jobInUse) return;
  jobInUse = j;
  jobUse(j || 'base');
  jobFxClear();
}

// his look: the job's, in whatever armour he wears (the job looks draw their own weapon)
const gearStyle0 = gearStyle;
gearStyle = function () {
  const j = jobOf(G.save);
  if (!j) return gearStyle0();
  const w = { ...(G.save.worn || newWorn()) };
  if (G.state === 'hub' && G.hubTab === 'forge' && ITEMS[Hub.tryOn]) w[ITEMS[Hub.tryOn].slot] = Hub.tryOn;
  return jobLook(j, SETS[j][w.armour] ? w.armour : null);
};
// (a job's cuts keep the job's colours, whatever weapon he holds: slashCols in pixel/gear-art.js)
// a crafted weapon's four-light heavy attack: each job has its own
const smashFor0 = smashFor;
smashFor = n => {
  const j = JOB.on, w = G.save && G.save.worn && G.save.worn.weapon;
  return j && n === 4 && FIN[j][w] ? FIN[j][w] : smashFor0(n);
};
// (its name, for the Forge)
const wfinName = id => (JOB.on && FIN[JOB.on][id] ? FIN[JOB.on][id] : WFIN[id]).name;

// ---------------------------------------------------------------- the effects the jobs add, in the game's loop
const simStep1 = simStep;
simStep = function (dt) { jobSync(); simStep1(dt); JobFX.update(dt); };
let jobDrawn = false;
const render1 = render;
render = function (alpha) { jobSync(); jobDrawn = false; render1(alpha); };
const fxClear1 = FX.clear.bind(FX);
FX.clear = function () { fxClear1(); jobFxClear(); };
const fxGround1 = FX.drawGround.bind(FX);
FX.drawGround = function (g) { fxGround1(g); JobFX.drawGround(g); };
const fxGhosts1 = FX.drawGhosts.bind(FX);
FX.drawGhosts = function (g, ...r) { fxGhosts1(g, ...r); if (!r.length && G.player) JobFX.drawFires(g, false, G.player.y); };
const fxFlames1 = FX.drawFlames.bind(FX);
FX.drawFlames = function (g) {
  if (!jobDrawn && G.player) { jobDrawn = true; JobFX.drawFires(g, true, G.player.y); JobFX.draw(g); }
  fxFlames1(g);
};

// ---------------------------------------------------------------- choosing a path
const JobPick = {
  on: false,        // opened from the hub to change paths
  later: false,     // put off for now (it comes back next time)
  armed: null, armedT: 0,
  art: null,

  wanted(s) { return G.state === 'hub' && (this.on || (jobOpen(s) && !jobOf(s) && !this.later)); },
  open() { this.on = true; this.armed = null; },
  close() { this.on = false; this.armed = null; if (!jobOf(G.save)) this.later = true; },
  load() {
    if (this.art) return;
    this.art = {};
    for (const j of ['gloam', 'mourn']) { const i = new Image(); i.src = `art/jobs/${j}.png?v=0.23.0`; this.art[j] = i; }
  },

  choose(job) {
    const s = G.save, was = jobOf(s);
    if (job === was) { this.close(); return; }
    if (was) {
      // a change: it costs, and he is asked twice
      const salt = (s.mats && s.mats.salt) || 0;
      if (salt < JOB_SWITCH.salt) { Sfx.play('deny'); this.armed = null; G.toast = { text: `CHANGING PATH COSTS ${JOB_SWITCH.salt} GRAVE SALT. YOU HAVE ${salt}`, t: 4 }; return; }
      if (this.armed !== job || this.armedT < G.time) { this.armed = job; this.armedT = G.time + 3; return; }
      s.mats.salt -= JOB_SWITCH.salt;
    }
    s.job = job;
    writeSave();
    this.on = false; this.armed = null;
    Sfx.play('flourish');
    G.toast = { text: `YOU WALK THE PATH OF THE ${JOB_INFO[job].name}`, t: 5 };
    jobSync();
    if (G.player) { G.player.recalc(); shadeBurst(G.player.x, G.player.y, 16, 70); }
  },

  draw() {
    this.load();
    const s = G.save, was = jobOf(s), m = Input.mouse;
    uiStart();
    // the backdrop: night violet, darker at the edges, with motes
    stamp(uiArt('pickbg', UI_W, UI_H, (R, g) => {
      const im = new ImageData(UI_W, UI_H), px = new Uint32Array(im.data.buffer), T = ['#030208', '#07050f', '#0d0a1c', '#16102c', '#21173e'].map(h => packRGB(...hexRGB(h)));
      for (let y = 0; y < UI_H; y++) for (let x = 0; x < UI_W; x++) {
        const d = Math.hypot((x - UI_W / 2) / (UI_W * 0.55), (y - UI_H * 0.55) / (UI_H * 0.7)), v = Math.max(0, 1 - d) * 4.2 + (1 - y / UI_H) * 0.3;
        px[y * UI_W + x] = T[Math.max(0, Math.min(4, Math.floor(v + bayer(x, y) * 0.9)))];
      }
      for (let i = 0; i < 70; i++) { const x = (hash2(i, 1, 3) * UI_W) | 0, y = (hash2(i, 2, 3) * UI_H) | 0; px[y * UI_W + x] = packRGB(...hexRGB(hash2(i, 3, 3) > 0.7 ? '#b49cff' : '#4a3488')); }
      g.putImageData(im, 0, 0);
    }), 0, 0);
    txt(was ? 'CHANGE YOUR PATH' : 'CHOOSE YOUR PATH', VW / 2, 62, 44, '#e2d6ff', 'center', 700, 6);
    txt(was ? `You walk the path of the ${JOB_INFO[was].name[0] + JOB_INFO[was].name.slice(1).toLowerCase()}.` : 'Two paths open. Only one can be walked.', VW / 2, 90, 15, '#a294c8', 'center', 600, 2);
    // the two cards
    const CW = 168, CH = 280, B = 4, X = { gloam: 256, mourn: 688 }, Y = 118;
    let hover = null;
    for (const job of ['gloam', 'mourn']) if (m.x >= X[job] && m.x <= X[job] + CW * 2 && m.y >= Y && m.y <= Y + CH * 2) hover = job;
    for (const job of ['gloam', 'mourn']) {
      const on = hover === job || (!hover && this.armed === job), J = JOB_INFO[job], x = X[job], y = Y - (on ? 4 : 0), mine = was === job;
      stamp(uiArt(`card${on}${mine}`, CW + B * 2, CH + B * 2 + 1, (R) => {
        const W = CW + B * 2, H = CH + B * 2, edge = '#04030a', frame = on ? '#8a62f0' : mine ? '#5a4aa0' : '#2c2648', light = on ? '#d8c8ff' : mine ? '#9a88d8' : '#4a4270';
        R(0, H, W, 1, 'rgba(0,0,8,0.6)');
        R(2, 0, W - 4, H, edge); R(0, 2, W, H - 4, edge); R(1, 1, W - 2, H - 2, edge);
        R(2, 1, W - 4, H - 2, frame); R(1, 2, W - 2, H - 4, frame); R(3, 2, W - 6, 1, light); R(2, 3, 1, H - 6, light);
        R(3, 3, W - 6, H - 6, edge);
        for (const [cx, cy, sx, sy] of [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]]) { R(cx + (sx > 0 ? 0 : -9), cy + (sy > 0 ? 0 : -2), 9, 2, light); R(cx + (sx > 0 ? 0 : -2), cy + (sy > 0 ? 0 : -9), 2, 9, light); }
      }), x - B * 2, y - B * 2);
      if (this.art[job].complete && this.art[job].naturalWidth) stamp(this.art[job], x, y);
      stamp(uiArt(`plate${job}${on}`, CW, 74, (R, g) => {
        const im = new ImageData(CW, 74), px = new Uint32Array(im.data.buffer);
        for (let j = 0; j < 74; j++) for (let i = 0; i < CW; i++) { const v = j / 74; if (v * 1.5 + bayer(i, j) * 0.6 > 0.55) px[j * CW + i] = packRGB(4, 3, 10, v * 1.5 + bayer(i, j) * 0.6 > 1.05 ? 245 : 170); }
        g.putImageData(im, 0, 0);
      }), x, y + (CH - 74) * 2);
      txt(J.name, x + CW, y + CH * 2 - 80, 30, on ? '#efe6ff' : '#bdb2d8', 'center', 700, 4, on ? '#5a32c8' : undefined);
      txtWrap(J.line, x + CW, y + CH * 2 - 56, CW * 2 - 40, 13, on ? '#d6caf4' : '#8e84ac', 'center', 1, 15);
      txt(mine ? 'YOUR PATH' : this.armed === job ? `CLICK AGAIN: ${JOB_SWITCH.salt} GRAVE SALT` : J.tags, x + CW, y + CH * 2 - 14, 12, mine ? '#ffd75a' : this.armed === job ? '#ffd75a' : on ? '#9a7cff' : '#5a5080', 'center', 600, 2);
      if (!on && hover) stamp(uiArt('dim', CW, CH, (R, g) => { const im = new ImageData(CW, CH), px = new Uint32Array(im.data.buffer); for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) if ((i + j) % 2) px[j * CW + i] = packRGB(2, 1, 6, 120); g.putImageData(im, 0, 0); }), x, y);
    }
    if (hover && m.lp) { m.lp = false; Sfx.play('ui'); this.choose(hover); }
    const salt = (s.mats && s.mats.salt) || 0;
    txt(was ? `Changing path costs ${JOB_SWITCH.salt} Grave Salt (you have ${salt}). Your talents stay.` : 'Click a path to take it. It can be changed later, at a heavy price.', VW / 2, 706, 13, '#7a70a0', 'center', 600, 1);
    if (btn(34, 670, 150, 34, was ? 'BACK' : 'NOT YET', { size: 11 })) this.close();
  },
};

const hubDraw1 = Hub.draw.bind(Hub);
Hub.draw = function () {
  if (!JobPick.wanted(G.save)) return hubDraw1();
  if (!this.on) this.enter(G.hubTab);
  JobPick.draw();
};
const hubUpdate1 = Hub.update.bind(Hub);
Hub.update = function (rdt) {
  if (JobPick.wanted(G.save) && Input.pressed.Escape) { Input.pressed.Escape = false; JobPick.close(); }
  hubUpdate1(rdt);
  JobFX.update(rdt);
};

// In STATUS: which path he walks, and the way to change it.
const drawStatusPanel1 = drawStatusPanel;
drawStatusPanel = function (x, y, w, h) {
  drawStatusPanel1(x, y, w, h);
  const s = G.save;
  if (G.state !== 'hub' || !jobOpen(s)) return;
  const j = jobOf(s), bx = x + w - 230, by = y + h - 52;
  txt(j ? `PATH: ${JOB_INFO[j].name}` : 'NO PATH CHOSEN YET', x + 50, by + 22, 14, j ? '#c8b4ff' : '#ffd75a', 'left', 700, 3);
  tipFor(bx, by, 190, 32, () => (j ? [['Change path', 'title'], [`Walk the other path for ${JOB_SWITCH.salt} Grave Salt.`], ['Your talents stay.']] : [['Choose a path', 'title'], ['The Gloamblade or the Mourncaller.']]));
  if (btn(bx, by, 190, 32, j ? 'CHANGE PATH' : 'CHOOSE A PATH', { size: 11, gap: 1 })) JobPick.open();
};
