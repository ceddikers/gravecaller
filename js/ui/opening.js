'use strict';
// The opening (the user asked for one, 2026-12-05). It plays once, on a new game, before he first comes home.
// His first gate, the Ashen Kennel: a party of four E-ranks, and only he comes back out. The people at home already
// talk about that ("You're the one who came back from the Kennel alone?"), so this shows it. Played on the title's own
// stage (ui/title.js: the gate in the ruined wall), with the hunter's real rig, three fallen hunters (pixel/run-art.js),
// eyes in the dark, and the System's first words. Two moments are his: he holds the command key to get up, and he
// walks into the gate himself. Escape skips it. Nothing in it is saved except that it was seen.

// t: when each beat starts, in seconds (the hold to get up waits for him, so the beats after it count from `rose`)
// cx: the middle of the words on screen, over the gate (the stage is the title's, laid out beside its menu)
const OPEN = {
  cx: HERO.x * TK,
  caption: [[0.6, 'THE ASHEN KENNEL'], [2.6, 'YOUR FIRST GATE. A PARTY OF FOUR E-RANKS']],
  lit: 3.4,          // the stage fades in
  torch: 5.6,        // the right-hand fire goes out
  howl: 6.6,         // the pack, in the dark
  down: 7.6,         // 'THREE OF THEM DID NOT GET UP'
  sys: 10.2,         // the System's window
  ask: 15.4,         // he may get up now
  hold: 1.1,         // how long the key is held to get up
  // after he gets up (seconds from `rose`)
  kneel: 0.5, stand: 2.0, walk: 3.2, giveUp: 9,
  // where things stand on the title's stage, in art pixels
  fallen: [[HERO.x - 74, 192], [HERO.x + 62, 186], [HERO.x - 44, 220]],
  eyes: [[84, 172, 0], [118, 188, 0.7], [506, 168, 1.6], [470, 192, 2.3], [536, 200, 3.1]],
  sysLines: ['E-RANK HUNTER', 'HEALTH: 1', 'GET UP'],
};

const Opening = {
  t: 0, hero: null, acc: 0, hold: 0, rose: 0, gone: 0, eyes: 1, said: {}, set: null,

  start() {
    G.state = 'opening'; G.sub = 'view';
    Hub.leave();
    Object.assign(this, { t: 0, acc: 0, hold: 0, rose: 0, gone: 0, eyes: 1, said: {}, burst: 0, walkT: 0 });
    G.room = { W: 1400, H: 1300 }; G.enemies = []; G.projectiles = []; G.allies = []; G.hazards = [];
    const h = this.hero = new Player();
    h.place(700, 700, Math.PI / 2 - 0.5);   // (fallen toward us, so the kneel reads; he turns to the gate as he walks)
    // lying where he fell
    h.dead = true; h.deadT = 9; h.state = 'dead';
    h.update(STEP);   // one step now, so he has a pose before the first frame draws him (a fast first frame had none)
    this.at0 = null;
    Sfx.intensity(false);
  },

  // The scene is over: home, walking out of the gate
  finish() {
    G.save.opened = true; writeSave();
    this.hero = null;
    Hub.enter('controls');
  },

  once(k) { if (this.said[k]) return false; this.said[k] = true; return true; },

  update(rdt) {
    this.t += rdt;
    const t = this.t, h = this.hero;
    if (Bind.menu('back')) { Bind.eatMenu('back'); this.finish(); return; }
    if (t > OPEN.torch && this.once('torch')) Sfx.play('torchOut');
    if (t > OPEN.howl && this.once('howl')) Sfx.play('packHowl');
    if (t > OPEN.down - 0.6 && this.once('beat')) this.beat = t;
    // a heartbeat, slowing, until he gets up
    if (!this.rose && t > OPEN.down - 0.6) {
      const gap = 0.9 + Math.min(1.1, (t - OPEN.down) * 0.12);
      if (t - (this.lastBeat || 0) > gap) { this.lastBeat = t; Sfx.play('esHeart', 0.6); }
    }
    // the System types
    if (t > OPEN.sys && !this.rose) {
      const n = this.typed();
      if (n > (this.blips || 0) + 2) { this.blips = n; Sfx.play('blip'); }
    }
    if (t > OPEN.sys && this.once('sys')) Sfx.play('learn');
    // he holds the key to get up
    if (!this.rose && t > OPEN.ask) {
      if (Bind.toggles() && Bind.pressed('command')) Bind.latch.command = !Bind.latch.command;
      this.hold = Bind.holding('command') ? this.hold + rdt : Math.max(0, this.hold - rdt * 2);
      if (this.hold >= OPEN.hold) {
        Bind.eat('command'); Bind.latch.command = false;
        this.rose = t; this.burst = 1;
        Sfx.play('ariseBreak'); Sfx.play('yelp');
        h.dead = false; h.state = 'move'; h.deadT = 0;
        h.rig.t = clonePose(PP.topple);
      }
    }
    this.burst = Math.max(0, this.burst - rdt * 0.8);
    if (this.rose) this.eyes = Math.max(0, this.eyes - rdt * 1.6);
    this.stepHero(rdt);
    if (this.gone) { this.gone += rdt; if (this.gone > 2.2) this.finish(); }
  },

  // how many letters of the System's lines are on screen
  typed() { return Math.max(0, Math.floor((this.t - OPEN.sys - 0.5) * 26)); },

  stepHero(rdt) {
    const h = this.hero;
    if (!h) return;
    this.acc = Math.min(this.acc + rdt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      G.simTime += STEP;
      const s = this.rose ? this.t - this.rose : -1;
      if (!this.rose) { h.update(STEP); continue; }
      // up onto one knee, a breath there, then up
      if (s < OPEN.stand) {
        const k = s < OPEN.kneel ? s / OPEN.kneel : 1;
        h.rig.t = s < OPEN.kneel ? mixPose(PP.topple, PP.kneel, easeOut(k)) : clonePose(PP.kneel);
        if (s >= OPEN.kneel) h.rig.t.st = mixStance(PP.kneel.st, PP.topple.st, 0.18 * Math.max(0, Math.sin((s - OPEN.kneel) * 6)));
        if (s > OPEN.kneel * 0.6 && this.once('knee')) Sfx.play('thud', 0.6);
        h.rig.vx = h.rig.vy = 0; h.rig.z = 0;
        h.rig.update(STEP);
        continue;
      }
      // then into the gate: his own keys, or on his own if he waits
      let my = 0;
      if (s > OPEN.walk) {
        const want = Bind.down('up') || Bind.down('down') || Bind.down('left') || Bind.down('right');
        if (want) this.walkT = Math.max(this.walkT, 0.01);
        if (want || s > OPEN.giveUp) my = -1;
      }
      if (this.gone) my = -1;
      h.readInput({ mx: 0, my, aim: { x: h.x, y: h.y - 200 } });
      h.update(STEP);
      if (!this.gone && this.heroArt()[1] < 160) { this.gone = 0.001; Sfx.play('doors'); }
    }
  },

  // Where the hero's feet are on the stage, in art pixels
  heroArt() {
    const h = this.hero, J = h.rig.J || h.rig.lerpJ(1);
    if (!J || !J.root) return [HERO.x, HERO.y];
    const rx = scrX(J.root.x, J.root.y), ry = scrY(J.root.x, J.root.y);
    if (!this.at0) this.at0 = [rx, ry];
    const k = BASE_ZOOM / APX;
    return [HERO.x + (rx - this.at0[0]) * k, HERO.y + (ry - this.at0[1]) * k];
  },

  draw() {
    const main = ctx;
    ctx = Lens.beginFlat();
    try { this.drawScene(); } finally { ctx = main; }
    Lens.focus = HERO.y * TK - 60;
    Lens.end(ctx, { tilt: 0.9 });
    uiStart();
    this.drawWords();
  },

  drawScene() {
    const t = this.t, A = ROOM_ART.kennel, h = this.hero;
    const lit = clamp((t - OPEN.lit) / 2.4, 0, 1), up = this.rose ? clamp((t - this.rose) / 1.5, 0, 1) : 0;
    this.set = this.set || bakeTitle();
    ctx.setTransform(TK, 0, 0, TK, LPAD, LPAD);
    ctx.fillStyle = '#000'; ctx.fillRect(-10, -10, TW + 20, TH + 20);
    ctx.drawImage(this.set, -6, -6);

    const fl = i => 0.86 + Math.sin(t * 9 + i * 2) * 0.07 + Math.sin(t * 23 + i) * 0.05;
    const torchOn = i => (i === 1 ? t < OPEN.torch : true);
    // the gate is failing until he gets up, then it opens for him
    const gate = (0.3 + Math.sin(t * 5.3) * 0.08 * (1 - up) + up * 0.55) * lit;
    Light.amb = [0.05 + 0.08 * lit, 0.05 + 0.08 * lit, 0.1 + 0.18 * lit];
    Light.list = [
      { sx: HERO.x, sy: 108, z: 0, r: 150, col: [80, 150, 255], a: gate },
      ...TITLE_FIRES.map(([x, y], i) => ({ sx: x, sy: y, z: 0, r: 88, col: A.light, a: torchOn(i) ? fl(i) * lit : 0 })),
      ...(this.burst > 0 ? [{ sx: HERO.x, sy: HERO.y - 10, z: 0, r: 140, col: [120, 80, 255], a: this.burst }] : []),
    ];
    const J = h && h.rig.lerpJ(clamp(this.acc / STEP, 0, 1));
    const [ax, ay] = h ? this.heroArt() : [HERO.x, HERO.y];
    const heroView = () => {
      const k = BASE_ZOOM * TK / APX, rx = scrX(J.root.x, J.root.y), ry = scrY(J.root.x, J.root.y);
      ctx.setTransform(k, 0, 0, k, LPAD + ax * TK - rx * k, LPAD + ay * TK - ry * k);
    };
    if (J) { heroView(); sprShadow(ctx, h.rig.spr, scrX(J.root.x, J.root.y), scrY(J.root.x, J.root.y), 0.05, 0.8, 0.5); ctx.setTransform(TK, 0, 0, TK, LPAD, LPAD); }
    Light.apply(ctx);

    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(ctx, HERO.x, 104, 78, '#2f6cff', 0.3 * gate);
    ctx.restore();
    drawPortal(ctx, HERO.x, 106, 46 * (0.7 + 0.3 * Math.max(up, 0.4)), '#3f8cff', t * 0.6, 1);
    TITLE_FIRES.forEach(([x, y], i) => {
      if (!torchOn(i)) {
        // a last thread of smoke where it was
        if (t - OPEN.torch < 3) drawMotePixels(ctx, [[x, Math.round(y - 4 - (t - OPEN.torch) * 9), '#6a6478', 0.5 * (1 - (t - OPEN.torch) / 3), false]], 1);
        return;
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y - 4, 34 * fl(i), A.flame[0], 0.2 * lit);
      glow(ctx, x, y - 4, 12 * fl(i), A.flame[1], 0.4 * lit);
      ctx.restore();
      const k = BASE_ZOOM * TK / APX;
      ctx.save(); ctx.setTransform(k, 0, 0, k, LPAD + x * TK, LPAD + y * TK); ctx.globalAlpha = lit;
      pixFlame(ctx, 0, 0, 0, 1, A.flame, i * 3, true);
      ctx.restore();
    });

    // the three who didn't get up, front to back so the nearest is drawn last
    const k = BASE_ZOOM * TK / APX;
    [...OPEN.fallen].sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => {
      ctx.save(); ctx.setTransform(k, 0, 0, k, LPAD + x * TK, LPAD + y * TK);
      sprDraw(ctx, fallenSprite(), 0, 0, { alpha: lit, shade: 0.5 - 0.2 * lit, rimL: 0.1 * lit, rimR: 0.25 * gate });
      ctx.restore();
      // and when he gets up, what is left of them rises toward him
      if (up > 0 && up < 1) {
        const motes = [];
        for (let j = 0; j < 6; j++) {
          const f = (up + j / 6) % 1, mx = x + (ax - x) * f + Math.sin(t * 3 + j + i) * 3, my = y - 14 + (ay - 20 - (y - 14)) * f - Math.sin(f * Math.PI) * 16;
          motes.push([Math.round(mx), Math.round(my), j % 2 ? '#9fd0ff' : '#eaf6ff', 0.7 * (1 - up), false]);
        }
        drawMotePixels(ctx, motes, 1);
      }
    });

    // eyes in the dark between the columns, closer as he fades; gone when he gets up
    if (t > OPEN.howl - 0.4 && this.eyes > 0) {
      const near = clamp((t - OPEN.howl) / 8, 0, 1);
      for (const [x, y, d] of OPEN.eyes) {
        const on = clamp((t - OPEN.howl - d) / 0.5, 0, 1) * this.eyes, blink = Math.sin(t * 1.3 + d * 4) > 0.97 ? 0 : 1;
        if (on <= 0 || !blink) continue;
        const ex = Math.round(x + (HERO.x - x) * 0.12 * near), ey = Math.round(y + near * 4);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        glow(ctx, ex + 2, ey, 7, '#ff3a2a', 0.22 * on);
        ctx.restore();
        ctx.globalAlpha = on;
        ctx.fillStyle = '#ff6a4a'; ctx.fillRect(ex, ey, 1, 1); ctx.fillRect(ex + 4, ey, 1, 1);
        ctx.fillStyle = '#ffd0b0'; ctx.fillRect(ex, ey, 1, 1);
        ctx.globalAlpha = 1;
      }
    }

    if (J) {
      heroView();
      renderBiped(ctx, J, gearStyle(), { rig: h.rig, rest: 1, dead: h.dead, alpha: clamp((ay - 146) / 16, 0, 1), rim: '#8cc4ff', light: { shade: 0.1 + 0.2 * (1 - lit), L: 0.2 + 0.2 * up, R: 0.25 * gate / 0.5 } });
      ctx.setTransform(TK, 0, 0, TK, LPAD, LPAD);
    }

    // black flame from his hand as he gets up
    if (this.burst > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, ax, ay - 10, 60 * (1.4 - this.burst * 0.4), '#6a4cff', 0.45 * this.burst);
      ctx.restore();
      const motes = [];
      for (let j = 0; j < 26; j++) {
        const a = j * 2.4, r = (1 - this.burst) * 46 + (j % 5) * 3;
        motes.push([Math.round(ax + Math.cos(a) * r), Math.round(ay - 8 + Math.sin(a) * r * 0.5 - (1 - this.burst) * 12), j % 3 ? '#8a6cff' : '#e4d8ff', this.burst, j % 4 === 0]);
      }
      drawMotePixels(ctx, motes, 1);
    }

    // ash drifting down
    const motes = [];
    for (let i = 0; i < 40; i++) {
      const x = (i * 45.8 + t * (1 + i % 3)) % (TW + 20) - 10, y = (i * 23.7 + t * (3 + i % 5)) % TH;
      motes.push([Math.round(x), Math.round(y), i % 4 ? '#6a7090' : '#b4c0c8', (0.25 + 0.3 * lit) * (0.6 + Math.sin(t + i) * 0.4), false]);
    }
    drawMotePixels(ctx, motes, 1);
    ctx.setTransform(TK, 0, 0, TK, LPAD, LPAD);
    // dark before the stage lights, and the white of the gate as he goes through it
    const dark = 1 - lit;
    if (dark > 0) { ctx.fillStyle = `rgba(0,0,0,${dark})`; ctx.fillRect(-10, -10, TW + 20, TH + 20); }
  },

  drawWords() {
    const t = this.t, s = this.rose ? t - this.rose : -1;
    // the captions, typed out and faded
    const cap = (str, at, y, size, col, until) => {
      if (t < at || (until && t > until + 0.8)) return;
      const n = Math.floor((t - at) * 34), a = until ? clamp((until + 0.8 - t) / 0.8, 0, 1) : 1;
      ctx.globalAlpha = a;
      txt(str.slice(0, n), OPEN.cx, y, size, col, 'center', 700, 4);
      ctx.globalAlpha = 1;
    };
    cap(OPEN.caption[0][1], OPEN.caption[0][0], 120, 26, '#ffffff', OPEN.sys - 1);
    cap(OPEN.caption[1][1], OPEN.caption[1][0], 156, 13, '#b8ccec', OPEN.sys - 1);
    cap('THE OTHER THREE ARE DEAD', OPEN.down, 652, 15, '#d7e0f4', OPEN.sys - 0.5);

    // the System's first words, in its own window
    if (t > OPEN.sys && !(s > 1.2)) {
      const a = clamp((t - OPEN.sys) / 0.4, 0, 1) * (s > 0 ? clamp(1 - (s - 0.4) / 0.8, 0, 1) : 1);
      const w = 520, hgt = 196, x = OPEN.cx - w / 2, y = 96;
      ctx.globalAlpha = a;
      panel(x, y, w, hgt, 'SYSTEM');
      let n = this.typed();
      OPEN.sysLines.forEach((l, i) => {
        const shown = l.slice(0, Math.max(0, n)); n -= l.length + 6;
        if (shown) txt(shown, OPEN.cx, y + 82 + i * 30, i === 2 ? 18 : 13, i === 2 ? '#ffffff' : '#9fd0ff', 'center', 700, i === 2 ? 4 : 2);
      });
      ctx.globalAlpha = 1;
    }
    // his part: hold to get up
    if (!this.rose && t > OPEN.ask) {
      const a = clamp((t - OPEN.ask) / 0.5, 0, 1), y = 652;
      ctx.globalAlpha = a;
      txt(`${Bind.holdWord()} [${Bind.label('command')}]  GET UP`, OPEN.cx, y, 16, '#d8ccff', 'center', 700, 3);
      box(OPEN.cx - 120, y + 20, 240, 6, '#0a0c1c'); box(OPEN.cx - 119, y + 21, 238 * clamp(this.hold / OPEN.hold, 0, 1), 4, '#8a6cff');
      ctx.globalAlpha = 1;
    }
    if (s > OPEN.walk && !this.gone) {
      const a = clamp((s - OPEN.walk) / 0.6, 0, 1) * (this.walkT ? 0 : 1);
      if (a > 0) { ctx.globalAlpha = a; txt(`${Bind.move()}  WALK OUT`, OPEN.cx, 652, 14, '#d4ecff', 'center', 700, 3); ctx.globalAlpha = 1; }
    }
    if (!this.gone && t > 1.2) txt('ESC  SKIP', 28, VH - 26, 11, 'rgba(180,205,255,0.5)', 'left', 600, 2);
    // into the gate: white-blue, then the line from the roll, then home
    if (this.gone) {
      const g = this.gone;
      box(0, 0, VW, VH, `rgba(${g < 0.6 ? '200,225,255' : '0,0,0'},${g < 0.6 ? g / 0.6 : 1})`);
      if (g > 0.7) { ctx.globalAlpha = clamp((g - 0.7) / 0.4, 0, 1) * clamp((2.2 - g) / 0.4, 0, 1); txt('YOU MADE IT OUT ALONE', VW / 2, VH / 2, 18, '#d7e0f4', 'center', 700, 4); ctx.globalAlpha = 1; }
    } else if (t < OPEN.lit) {
      // (the captions sit over black until the stage lights)
    }
  },
};
