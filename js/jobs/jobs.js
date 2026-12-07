'use strict';
// The two jobs (docs/plan/07). After Eschar (the C-rank promotion) the hunter chooses a path: the Gloamblade or the
// Mourncaller. The choice is kept in the save (s.job). Changing it later costs Grave Salt, in the hub; talents stay.
// The looks are in jobs/look.js, the combos in jobs/moves.js, each crafted weapon's four-light heavy attack in
// jobs/finishers.js, the skills and the talents that change attacks in jobs/abilities.js. This file puts them to work.

const JOB_INFO = {
  gloam: { name: 'GLOAMBLADE', line: 'Fights up close with a sword, a shadow arm and black fire.', tags: 'SWORD  -  SHADOW ARM  -  BLACK FIRE' },
  mourn: { name: 'MOURNCALLER', line: 'Fights with a scythe and leans on more shadows.', tags: 'SCYTHE  -  SHADOWS  -  GRAVE THREADS' },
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
  return jobLook(j, SETS[j][w.armour] ? w.armour : null, w.weapon);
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
let jobDrawn = false, jobBanded = false;
// Every effect at its own depth (Depth in fx/fx.js): the world's bodies and props are cut into slices by how near the
// viewer they stand, and each slice that holds an effect becomes one more thing sorted in among them, which draws the
// effects in it: shadow fires, flames, slashes, sparks, skill effects, shots, his sword's smear, and the effects bosses
// spread over the arena. Whatever is drawn after the last slice finds nothing left to draw.
function depthSlices() {
  const r = G.room, p = G.player, keys = [p, ...G.enemies, ...G.allies, ...G.decoys, ...G.phantoms, ...G.corpses, ...(r.things || []).filter(t => !t.jobBand), ...((r.set && r.set.props) || [])];
  const ys = [...new Set(keys.filter(e => e && !e.absent && !(e.hidden && !e.def)).map(e => e.y))].sort((a, b) => a - b);
  const slot = y => { let lo = 0, hi = ys.length; while (lo < hi) { const m = (lo + hi) >> 1; if (ys[m] <= y) lo = m + 1; else hi = m; } return lo; };
  const used = new Map(), mark = (y, what) => { const i = slot(y); let u = used.get(i); if (!u) used.set(i, (u = {})); u[what] = true; };
  const span = (a, b, what) => { for (let i = slot(a); i <= slot(b); i++) { let u = used.get(i); if (!u) used.set(i, (u = {})); u[what] = true; } };
  for (const f of FX.flames) mark(f.y, 'chunky');
  for (const q of FX.slashes) mark((q.src || q).y + 0.5, 'chunky');
  for (const q of [...FX.cuts, ...FX.jaws, ...FX.bits]) mark(q.y, 'chunky');
  for (const q of [...FX.parts, ...FX.stars]) mark(q.y, 'fx');
  for (const q of SkillFX.list) if (q.pics || SKF_OVER[q.kind]) mark(q.y, 'chunky');
  for (const u of JobFX.puffs) mark(u.y, 'fire');
  for (const q of JobFX.thorns) mark(q.y, 'fire');
  for (const q of JobFX.list) {
    if (q.cy !== undefined) { const R = Math.max(q.r0 || 0, q.r1 || 0, q.r || 0) + (q.dr || 0) + 40; span(q.cy - R, q.cy + R, 'fire'); }
    else if (q.y0 !== undefined) span(Math.min(q.y0, q.y1 === undefined ? q.y0 : q.y1) - 20, Math.max(q.y0, q.y1 === undefined ? q.y0 : q.y1) + 20, 'fire');
    else if (q.y !== undefined) span(q.y - 20, q.y + 20, 'fire');
  }
  for (const q of JobFX.list) { const R = q.t >= 0 && JobFX.reach(q); if (R) span(R[0], R[1], 'shade'); }
  for (const [e] of JOB.threads) mark(e.y + 0.5, 'shade');
  for (const q of FX.ghosts) if (q.wy != null && !q.tag) mark(q.wy - 0.01, 'ghost');
  // effects a boss draws itself that reach out over the arena (its depths: where each one stands)
  const sbs = G.boss ? [G.boss, G.boss.body].filter(o => o && o.spread && o.depths) : [];
  for (const o of sbs) o.depths((a, b = a) => span(a, b, 'spread'));
  for (const pr of G.projectiles) { if (!pr._draw0) { const d0 = pr.draw; pr._draw0 = d0; pr.draw = function (g) { if (!Depth.after) d0.call(this, g); }; } mark(pr.y, 'shots'); }
  const bfx = r.goal && r.goal.over && G.boss && G.boss.body && G.boss.body.fx && G.boss.body.fx.over ? G.boss.body.fx : null;
  if (bfx) for (const l of ['fields', 'giants', 'air', 'blooms']) for (const q of bfx[l] || []) mark(q.y !== undefined ? q.y : q.from ? q.from.y : 1e8, 'boss');
  // his own: the job's effects round him and his sword's smear, just in front of him
  if (p && !p.absent) mark(p.y + 0.5, 'own');
  if (!used.size) return [];
  const last = Math.max(...used.keys());
  return [...used].map(([i, u]) => {
    const lo = i ? ys[i - 1] : -1e9, hi = i < ys.length ? ys[i] : 1e9;
    return { jobBand: true, thing: true, x: 0, y: i === 0 ? hi - 0.25 : i === ys.length ? lo + 0.25 : (lo + hi) / 2, z: 0, r: 0, update() {},
      draw(g) {
        Depth.band = [lo, hi];
        try {
          if (u.ghost) FX.drawGhosts(g);
          if (u.spread) for (const o of sbs) o.spread(g);
          if (u.shade) JobFX.draw(g);
          if (u.fire) JobFX.drawFires(g, true, 0);
          if (u.chunky || u.own) Lens.chunky(q => {
            FX.drawFlames(q); FX.drawSlashes(q, G.settings.style); SkillFX.over(q);
            if (u.own) { Depth.band = null; drawSmear(q, p.smear, gearStyle(), G.simTime); Depth.band = [lo, hi]; }
          });
          if (u.shots) for (const pr of G.projectiles) if (Depth.in(pr.y)) pr._draw0(g);
          if (u.fx) FX.draw(g);
          if (u.boss && bfx) bfx.over(g);
        } finally { Depth.band = null; if (i === last) Depth.after = true; }
      } };
  });
}
const render1 = render;
render = function (alpha) {
  jobSync(); jobDrawn = false;
  const r = G.room;
  jobBanded = Depth.on = !!(r && G.player && G.state === 'run' && G.sub !== 'cine');
  if (jobBanded) {
    // each body's draw notes its depth, so an afterimage it leaves stays there
    for (const e of [G.player, ...G.enemies, ...G.allies, ...G.decoys, ...G.phantoms]) if (e && typeof e.draw === 'function' && !e._depthDraw) { const d0 = e.draw; e._depthDraw = true; e.draw = function (...a) { const was = Depth.cur; Depth.cur = this.y; try { return d0.apply(this, a); } finally { Depth.cur = was; } }; }
    if (!r.things) r.things = []; r.things = r.things.filter(t => !t.jobBand); r.things.push(...depthSlices());
  }
  try { render1(alpha); } finally { Depth.after = false; Depth.band = null; Depth.on = false; Depth.cur = null; if (r && r.things) r.things = r.things.filter(t => !t.jobBand); }
};
const fxClear1 = FX.clear.bind(FX);
FX.clear = function () { fxClear1(); jobFxClear(); };
const fxGround1 = FX.drawGround.bind(FX);
FX.drawGround = function (g) { fxGround1(g); JobFX.drawGround(g); };
const fxGhosts1 = FX.drawGhosts.bind(FX);
FX.drawGhosts = function (g, ...r) { fxGhosts1(g, ...r); if (!r.length && G.player && !jobBanded) JobFX.drawFires(g, false, G.player.y); };
const fxFlames1 = FX.drawFlames.bind(FX);
FX.drawFlames = function (g) {
  if (!jobDrawn && G.player) { jobDrawn = true; if (!jobBanded) { JobFX.drawFires(g, true, G.player.y); JobFX.draw(g); } }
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
    // the points in the old Path tree move to the talents in the same places on the new one
    if (was && BRANCHES[was] && BRANCHES[job]) BRANCHES[was].nodes.forEach((n, i) => { if (s.talents[n.id]) { delete s.talents[n.id]; s.talents[BRANCHES[job].nodes[i].id] = true; } });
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
    txt(was ? `Changing path costs ${JOB_SWITCH.salt} Grave Salt (you have ${salt}). Your talents stay.` : 'Click a path to take it. A C-rank hunter must walk one. It can be changed later, at a heavy price.', VW / 2, 706, 13, '#7a70a0', 'center', 600, 1);
    // (no way out before the first pick: from C rank on there is no plain hunter, the user 2026-12-07)
    if (was && btn(34, 670, 150, 34, 'BACK', { size: 11 })) this.close();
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
  if (JobPick.wanted(G.save) && Bind.menu('back')) { Bind.eatMenu('back'); if (jobOf(G.save)) JobPick.close(); }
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
