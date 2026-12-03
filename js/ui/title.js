'use strict';
// Title screen and main menu. The hero stands before an open gate and turns to follow the cursor;
// shadow soldiers rise out of the floor behind him one by one.

// The scene is drawn with a closer lens than the game: TK scene pixels per art pixel. Positions are
// art pixels from the top left of the view.
const TK = 3, TW = Math.ceil(VW / TK), TH = Math.ceil(VH / TK);
const HERO = { x: 294, y: 199 };                  // the hero's feet
const SOLDIERS = [                                // dx from the hero, y, rise delay
  [-50, 180, 0.7], [50, 180, 0.85], [-88, 187, 1.05], [88, 187, 1.2], [-124, 196, 1.4], [122, 196, 1.55],
];
const TITLE_FIRES = [[HERO.x - 76, 138], [HERO.x + 76, 138]];

const Title = {
  hero: null, acc: 0, t: 0, sel: 0, panel: null, confirmNew: 0, fade: 1,

  enter() {
    G.state = 'title';
    Hub.leave();
    this.panel = null; this.confirmNew = 0; this.fade = 1; this.t = 0; this.sel = 0;
  },

  hasProgress() {
    const s = G.save;
    return s.level > 1 || s.xp > 0 || s.clears > 0 || s.shadows.length > 0;
  },

  items() {
    const list = [];
    if (this.hasProgress()) list.push(['continue', 'CONTINUE']);
    list.push(['new', this.confirmNew > G.time ? 'CLICK AGAIN TO ERASE SAVE' : 'NEW GAME']);
    list.push(['controls', 'CONTROLS'], ['options', 'OPTIONS'], ['bestiary', 'BESTIARY'], ['showcase', 'ANIMATION SHOWCASE']);
    return list;
  },

  act(id) {
    if (id === 'continue') { if (Run.saved()) this.panel = this.panel === 'resume' ? null : 'resume'; else this.toHub('status'); }
    else if (id === 'new') {
      if (!this.hasProgress() || this.confirmNew > G.time) {
        G.save = newSave(); writeSave(); this.confirmNew = 0;
        this.toHub('controls');
      } else this.confirmNew = G.time + 3;
    } else if (id === 'controls' || id === 'options') this.panel = this.panel === id ? null : id;
    else if (id === 'bestiary') Bestiary.enter();
    else if (id === 'showcase') window.location.href = 'showcase.html';
  },

  toHub(tab) { Hub.enter(tab); },

  update(rdt) {
    this.t += rdt;
    this.fade = Math.max(0, this.fade - rdt * 1.4);
    const items = this.items(), pr = Input.pressed;
    if (pr.KeyW || pr.ArrowUp) { this.sel = (this.sel + items.length - 1) % items.length; Sfx.play('ui'); }
    if (pr.KeyS || pr.ArrowDown) { this.sel = (this.sel + 1) % items.length; Sfx.play('ui'); }
    this.sel = clamp(this.sel, 0, items.length - 1);
    if (pr.Enter || pr.Space) { Sfx.play('ui'); this.act(items[this.sel][0]); }
    if (pr.Escape) this.panel = null;
    this.updateHero(rdt);
  },

  // The hero is a real Player rig standing idle, so he breathes, shifts weight and re-plants his
  // feet when he turns, exactly as in the game.
  updateHero(rdt) {
    G.room = G.room || { W: 1400, H: 1300 };
    G.enemies = G.enemies || []; G.projectiles = G.projectiles || [];
    if (!this.hero) { this.hero = new Player(); this.hero.place(700, 700, 0); }
    const h = this.hero, m = Input.mouse;
    const seen = m.x || m.y;
    // he turns left and right after the cursor but always keeps his face toward the viewer
    const o = seen ? fromScr(m.x / TK - HERO.x, Math.max(26, m.y / TK - HERO.y + 60)) : fromScr(-60, 110);
    const aim = { x: h.x + o.x, y: h.y + o.y };
    this.acc = Math.min(this.acc + rdt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      G.simTime += STEP;
      h.readInput({ mx: 0, my: 0, aim });
      h.update(STEP);
    }
  },

  draw() {
    const main = ctx;
    ctx = Lens.beginFlat();
    try { this.drawScene(); } finally { ctx = main; }
    Lens.focus = HERO.y * TK - 60;
    Lens.end(ctx, { tilt: 0.9 });
    // darker behind the menu
    uiStart();
    sideFade(0, 620);
    this.drawMenu();
  },

  // art pixels (TK scene pixels each)
  artView() { ctx.setTransform(TK, 0, 0, TK, LPAD, LPAD); },

  drawScene() {
    const t = G.time, A = ROOM_ART.kennel;
    this.set = this.set || bakeTitle();
    this.artView();
    ctx.drawImage(this.set, -6, -6);

    const fl = i => 0.86 + Math.sin(t * 9 + i * 2) * 0.07 + Math.sin(t * 23 + i) * 0.05;
    const gate = 0.82 + Math.sin(t * 1.7) * 0.08;
    Light.amb = [0.16, 0.17, 0.36];
    Light.list = [
      { sx: HERO.x, sy: 108, z: 0, r: 150, col: [80, 150, 255], a: gate },
      { sx: HERO.x, sy: 190, z: 0, r: 120, col: [90, 150, 255], a: 0.6 },
      ...TITLE_FIRES.map(([x, y], i) => ({ sx: x, sy: y, z: 0, r: 88, col: A.light, a: fl(i) })),
    ];
    // the hero's shadow, thrown forward by the gate
    const h = this.hero, J = h && h.rig.lerpJ(clamp(this.acc / STEP, 0, 1));
    const heroView = () => {
      const k = BASE_ZOOM * TK / APX, rx = scrX(J.root.x, J.root.y), ry = scrY(J.root.x, J.root.y);
      ctx.setTransform(k, 0, 0, k, LPAD + HERO.x * TK - rx * k, LPAD + HERO.y * TK - ry * k);
      return [rx, ry];
    };
    if (J) {
      const [rx, ry] = heroView();
      sprShadow(ctx, h.rig.spr, rx, ry, 0.05, 0.8, 0.5);
      this.artView();
    }
    Light.apply(ctx);

    // the gate, its glow, and its light lying on the steps
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, HERO.x, 104, 78, '#2f6cff', 0.3 * gate);
    ctx.restore();
    drawPortal(ctx, HERO.x, 106, 46, '#3f8cff', t * 0.6, 1);
    TITLE_FIRES.forEach(([x, y], i) => {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y - 4, 34 * fl(i), A.flame[0], 0.2);
      glow(ctx, x, y - 4, 12 * fl(i), A.flame[1], 0.4);
      ctx.restore();
      const k = BASE_ZOOM * TK / APX;
      ctx.save(); ctx.setTransform(k, 0, 0, k, LPAD + x * TK, LPAD + y * TK);
      pixFlame(ctx, 0, 0, 0, 1, A.flame, i * 3, true);
      ctx.restore();
    });

    SOLDIERS.forEach(([dx, y, delay], i) => drawRisingShadow(HERO.x + dx, y, t, clamp((this.t - delay) / 0.9, 0, 1), i));

    if (J) {
      heroView();
      renderBiped(ctx, J, gearStyle(), { rig: h.rig, rest: 1, rim: '#8cc4ff', light: { shade: 0.06, L: 0.35, R: 0.35 } });
      this.artView();
    }

    // slanting light, and motes rising through it
    for (let i = 0; i < 4; i++) drawShaft(ctx, HERO.x - 104 + i * 78, 200, shaftArt(220, 77, 13, 30, '#96beff', 0.16), clamp(0.75 + Math.sin(t * 0.5 + i * 2) * 0.25, 0, 1), 1);
    const motes = [];
    for (let i = 0; i < 70; i++) {
      const x = (i * 45.8 + t * (2 + i % 5)) % (TW + 20) - 10, y = TH - ((i * 23.7 + t * (4 + i % 7 * 1.6)) % TH);
      motes.push([Math.round(x), Math.round(y), i % 4 ? '#6f9cff' : '#ffc070', 0.5 + Math.sin(t * 2 + i) * 0.3, i % 4 === 3]);
    }
    drawMotePixels(ctx, motes, 1);
  },

  drawMenu() {

    // logo
    const lk = easeOut(clamp(this.t / 1.2, 0, 1));
    ctx.globalAlpha = lk;
    // smaller beside an open panel, which would cover the end of it
    const size = this.panel ? 44 : 66, gap = this.panel ? 4 : 12;
    txt('GRAVECALLER', 84 - (1 - lk) * 30, 176, size, '#ffffff', 'left', 800, gap);
    const lw = txtWidth('GRAVECALLER', size, gap) - 2;
    box(86, 196, lw * lk, 2, '#5fa8f8'); box(86, 198, lw * lk, 2, '#1c3c88');
    if (lk > 0.98) diamond(86 + lw, 197, 3, '#7cc0ff');
    txt('ARISE', 88, 230, 15, '#b49cff', 'left', 700, 14);
    ctx.globalAlpha = 1;

    // menu
    const items = this.items();
    const mouseMoved = Input.mouse.x !== this.lastMx || Input.mouse.y !== this.lastMy;
    this.lastMx = Input.mouse.x; this.lastMy = Input.mouse.y;
    items.forEach(([id, label], i) => {
      const x = 84, y = 290 + i * 58, w = 320, hgt = 46;
      const k = easeOut(clamp((this.t - 0.3 - i * 0.07) / 0.4, 0, 1));
      if (k <= 0) return;
      const m = Input.mouse;
      if (mouseMoved && m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + hgt) this.sel = i;
      ctx.globalAlpha = k;
      const warn = id === 'new' && this.confirmNew > G.time;
      if (btn(x - (1 - k) * 40, y, w, hgt, label, { size: warn ? 12 : 15, active: this.sel === i || this.panel === id })) this.act(id);
      ctx.globalAlpha = 1;
    });
    txt('W / S OR ARROWS TO CHOOSE   ·   ENTER TO SELECT', 86, 656, 11, 'rgba(180,205,255,0.7)', 'left', 600, 2);

    if (this.panel === 'controls') drawControlsPanel(520, 70, 710, 580);
    else if (this.panel === 'options') drawOptionsPanel(520, 70, 710, 580);
    else if (this.panel === 'resume') RunUI.resume(520, 110, 710, 460);

    if (this.fade > 0) box(0, 0, VW, VH, `rgba(0,0,0,${this.fade})`);
  },
};

// The title's stage: a great gate in a ruined wall, steps down to the flagstones, broken columns.
function bakeTitle() {
  const A = ROOM_ART.kennel, FR = packRamp(A.floor), WR = packRamp(A.wall), w = TW + 12, h = TH + 12, mid = HERO.x;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), img = g.createImageData(w, h), px = new Uint32Array(img.data.buffer);
  const foot = 152;                                        // where the wall meets the top step
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = i - 6, y = j - 6, d = Math.abs(x - mid), z = foot - 1 - y;
      let col;
      if (z >= 0) {
        const aw = 50, spring = 52, e = d / aw;
        const top = spring + Math.sqrt(Math.max(0, 1 - e * e)) * 48;
        const rim = Math.hypot(d / (aw + 9), Math.max(0, z - spring) / 57);
        const pd = Math.min(...[-128, -78, 78, 128, -206, -262].map(o => Math.abs(x - mid - o)));
        const broken = 118 + Math.round(Math.sin(x * 0.07) * 9 + hash2(x >> 3, 4) * 10 + (x > mid ? -(x - mid) * 0.12 : 0));
        if (d < aw && z < top) col = toneAt(WR, 0.03 + 0.14 * clamp(1 - Math.min(aw - d, top - z) / 8, 0, 1), i, j);
        else if (d < aw + 9 && rim < 1.03 && (z >= spring || d >= aw)) {
          const a = z > spring ? Math.atan2(z - spring, x - mid) * 8 : z / 9;
          col = toneAt(WR, modp(a, 1) < 0.1 ? 0.08 : rim > 0.98 ? 0.35 : d < aw + 2 || rim < 0.9 ? 1 : 0.78, i, j, 0.3);
        } else if (pd < 13) {
          const wide = z < 9 ? 13 : 10;
          if (pd < wide) col = toneAt(WR, 0.76 - (pd / wide) ** 2 * 0.5 + (z === 8 ? 0.25 : z % 22 === 0 ? -0.4 : pd % 6 === 4 ? -0.12 : 0), i, j, 0.4);
          else col = toneAt(WR, coursed(x + 300, z, 12) * 0.6, i, j);
        } else if (z > broken) col = toneAt(WR, 0.02 + (hash2(i >> 2, j >> 2, 3) > 0.985 ? 0.5 : 0), i, j, 0.2);
        else col = toneAt(WR, (z > broken - 2 ? 0.9 : coursed(x + 300, z, 12)) * (z < 14 ? 0.55 + z / 32 : 1), i, j);
      } else {
        const sy = y - foot, half = 92 + sy * 0.9;
        if (sy < 27 && d < half) {
          // four broad steps
          const st = sy % 7;
          col = toneAt(FR, (st === 0 ? 0.95 : st < 4 ? 0.66 : st === 4 ? 0.5 : 0.22) + (modp(x + Math.floor(sy / 7) * 13, 30) === 0 ? -0.35 : 0) + (d > half - 3 ? -0.2 : 0) + (hash2(i >> 1, j >> 1, 6) > 0.95 ? -0.15 : 0), i, j, 0.4);
        } else {
          const f = flagstone(x + 60, y + 30, 21);
          col = toneAt(FR, f.v * (sy < 8 && d >= half ? 0.6 : 1) * (d >= half && d < half + 6 && sy < 30 ? 0.6 : 1), i, j);
        }
      }
      px[j * w + i] = col;
    }
  }
  g.putImageData(img, 0, 0);
  const rng = seeded(5), K = { g, at: (x, y) => ({ x: Math.round(x) + 6, y: Math.round(y) + 6 }) };
  const pick = () => {
    for (let t = 0; t < 30; t++) { const x = rng() * TW, y = foot + 8 + rng() * (TH - foot - 8); if (Math.abs(x - mid) > 100 + (y - foot) * 0.6 || y > 222) return { x, y }; }
    return null;
  };
  scatter(K, A, rng, { pick, kinds: [['moss', 12], ['crack', 8], ['puddle', 2], ['rubble', 8], ['bone', 4], ['skull', 2], ['tuft', 24]] });
  // banners either side of the gate
  for (const s of [-1, 1]) {
    const x0 = mid + s * 103 - 8 + 6, top = 46;
    for (let i = 0; i < 17; i++) {
      const len = 44 + Math.round(Math.sin(i * 1.9 + s) * 3 + (i > 4 && i < 12 ? 7 : 0));
      for (let j = 0; j < len; j++) {
        const fold = Math.sin(i * 0.9 + j * 0.04);
        g.fillStyle = i === 0 || i === 16 ? A.cloth[0] : A.cloth[fold > 0.45 ? 2 : fold < -0.4 ? 0 : 1];
        if (Math.abs(Math.hypot(i - 8, (j - 20) * 0.8) - 5) < 0.8 || (i === 8 && j > 15 && j < 30)) g.fillStyle = '#e0b860';
        g.fillRect(x0 + i, top + j, 1, 1);
      }
    }
    g.fillStyle = '#c89c48'; g.fillRect(x0 - 2, top - 2, 21, 2);
  }
  // the fire bowls' stands
  for (const [x, y] of TITLE_FIRES) {
    g.fillStyle = '#1c1620'; g.fillRect(x + 5, y + 8, 3, 18); g.fillRect(x + 1, y + 26, 11, 2);
    g.fillStyle = '#4c4250'; g.fillRect(x, y + 4, 13, 4); g.fillRect(x + 2, y + 8, 9, 2);
    g.fillStyle = '#a08a70'; g.fillRect(x - 1, y + 3, 15, 1);
  }
  return c;
}

// A shadow knight: V violet edge, A/a armour, k the dark inside, e eyes, w/W blade
const SHADE_KNIGHT = [
  '........V...........',
  '.......VAV..........',
  '......VAAa..........',
  '.....VAAAAa.........',
  '....VAAAAAAa........',
  '....VAkkkkAa........',
  '....VAekkeAa........',
  '....VAkkkkAa........',
  '.....VAkkAa.........',
  '.VVV..VAAa..VVa.....',
  'VAAAV.VAAa.VAAAa....',
  'VAAAAVAVVAaAAAAa....',
  'VAAAaAAAAAAaAAAa....',
  '.VAa.VAAAAa.aAa..V..',
  '.VAa.VAVVAa.aAa.VVV.',
  '.VAa..AAAA..aAa..w..',
  '.VAa.VAAAAa.VAAaawW.',
  '.VAa.VAVVAa..VAAaw..',
  '..Va.VAAAAa......w..',
  '..Aa.VAAAAa......wW.',
  '....VAAaaAAa.....w..',
  '....VAa..AAa.....wW.',
  '....VAa..VAa.....w..',
  '....VAa..VAa.....wW.',
  '....VAa..VAa.....w..',
  '....VAa..VAa.....w..',
  '...VAAa..VAAa....w..',
  '...VAAa..VAAa.......',
];
let shadeKnight = null;

// One knight rising out of the floor. k is how far it has risen (0 hidden, 1 standing).
function drawRisingShadow(x, y, t, k, seed) {
  if (k <= 0) return;
  if (!shadeKnight) {
    shadeKnight = {};
    prBegin(-12, -32, 12, 2); prPart();
    prArt(SHADE_KNIGHT, { V: PK('#6a4ce0'), A: PK('#1d1740'), a: PK('#0f0b26'), k: PK('#05030e'), e: PK('#e4d8ff'), w: PK('#8a78e8'), W: PK('#d8d0ff') }, -8, -28);
    sprKeep(shadeKnight, true, null);
  }
  const h = shadeKnight.h, rise = Math.round((1 - easeOut(k)) * 32), sway = Math.sin(t * 1.3 + seed * 1.7) > 0.6 ? 1 : 0;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glow(ctx, x, y - 4, 24, '#4a2cff', 0.35 * k);
  ctx.restore();
  const motes = [];
  for (let i = 0; i < 5; i++) {
    const a = t * 0.8 + i * 1.6 + seed, up = (t * 8 + i * 6 + seed * 3) % 28;
    motes.push([Math.round(x + Math.cos(a) * 10), Math.round(y - 3 - up), '#8a6cff', k * (1 - up / 28), up < 12]);
  }
  drawMotePixels(ctx, motes, 1);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 30, y - 40, 60, 41); ctx.clip();      // below the floor stays hidden
  const flip = seed % 2 ? 1 : -1;
  ctx.translate(Math.round(x), Math.round(y) + rise - (rise ? 0 : sway)); ctx.scale(flip, 1);
  ctx.drawImage(shadeKnight.c, 0, 0, shadeKnight.w, h, shadeKnight.ox, shadeKnight.oy, shadeKnight.w, h);
  ctx.globalCompositeOperation = 'lighter';
  const eye = (0.6 + Math.sin(t * 2.2 + seed) * 0.25) * k;
  for (const ex of [-1.5, 1.5]) glow(ctx, ex, -21.5, 3.4, '#a080ff', eye);
  ctx.restore();
}

function drawOptionsPanel(x, y, w, h) {
  panel(x, y, w, h, 'OPTIONS');
  txt('ART STYLE', x + 60, y + 110, 14, '#7fe0ff', 'left', 800, 3);
  ['A', 'B'].forEach((k, i) => {
    const on = G.settings.style === k;
    if (btn(x + 60 + i * 300, y + 130, 280, 46, `${k}.  ${STYLES[k].name.toUpperCase()}`, { size: 13, active: on })) {
      G.settings.style = k; writeSettings();
    }
  });
  txtWrap('Changes the look of every character. Close this panel to see the hero in it, or compare both styles side by side, in slow motion, on the showcase page.', x + 60, y + 208, w - 120, 13, '#d7e8ff', 'left', 0, 20);
  if (btn(x + 60, y + 262, 280, 40, 'OPEN THE SHOWCASE', { size: 12 })) window.location.href = 'showcase.html';

  const bl = G.settings.blur !== false;
  if (btn(x + 360, y + 262, 280, 40, `DEPTH BLUR: ${bl ? 'ON' : 'OFF'}`, { size: 12, active: bl })) { G.settings.blur = !bl; writeSettings(); }

  // a boss's scenes, once seen: sped up and cut short (as they were made), or whole every time
  txt('CUTSCENES', x + 60, y + 334, 14, '#7fe0ff', 'left', 800, 3);
  const full = G.settings.scenes === 'full';
  if (btn(x + 60, y + 352, 280, 40, 'SPED UP ON REPEAT', { size: 12, active: !full })) { G.settings.scenes = 'short'; writeSettings(); }
  if (btn(x + 360, y + 352, 280, 40, 'ALWAYS FULL', { size: 12, active: full })) { G.settings.scenes = 'full'; writeSettings(); }
  txtWrap('Once you have watched a boss arrive or transform, it can play a quicker version next time, or the whole scene every time.', x + 60, y + 410, w - 120, 13, '#d7e8ff', 'left', 0, 20);

  txt('BUILD', x + 60, y + 470, 14, '#7fe0ff', 'left', 800, 3);
  txt(`Version ${GAME_VERSION}  ·  ${BUILD_NAME}`, x + 60, y + 496, 13, 'rgba(215,232,255,0.85)', 'left', 600, 0.5);
  txt('Progress saves in this browser automatically.', x + 60, y + 516, 13, 'rgba(215,232,255,0.85)', 'left', 600, 0.5);

  if (btn(x + w - 200, y + h - 62, 150, 34, 'CLOSE', { size: 12 })) Title.panel = null;
}

// Bottom-right corner on every screen. Dimmer during a run so it never competes with the fight.
function drawVersion() {
  const a = G.state === 'run' ? 0.45 : 0.75;
  txt(`v${GAME_VERSION}  ·  ${BUILD_NAME.toUpperCase()}`, VW - 16, VH - 14, 11, `rgba(180,205,255,${a})`, 'right', 600, 2);
}
