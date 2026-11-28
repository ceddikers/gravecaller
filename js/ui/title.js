'use strict';
// Title screen and main menu. The hero stands before an open gate and turns to follow the cursor;
// shadow soldiers rise out of the floor behind him one by one.

const HERO = { x: 880, y: 600, s: 2.6 };          // screen position of the hero's feet, and his scale
const SOLDIERS = [                                // dx from the hero, depth row y, scale, rise delay
  [-150, 548, 0.95, 0.7], [150, 548, 0.95, 0.85],
  [-270, 530, 0.8, 1.05], [270, 530, 0.8, 1.2],
  [-375, 514, 0.66, 1.4], [375, 514, 0.66, 1.55],
];

const Title = {
  hero: null, acc: 0, t: 0, sel: 0, panel: null, confirmNew: 0, fade: 1,

  enter() {
    G.state = 'title';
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
    list.push(['controls', 'CONTROLS'], ['options', 'OPTIONS'], ['showcase', 'ANIMATION SHOWCASE']);
    return list;
  },

  act(id) {
    if (id === 'continue') this.toHub('status');
    else if (id === 'new') {
      if (!this.hasProgress() || this.confirmNew > G.time) {
        G.save = newSave(); writeSave(); this.confirmNew = 0;
        this.toHub('controls');
      } else this.confirmNew = G.time + 3;
    } else if (id === 'controls' || id === 'options') this.panel = this.panel === id ? null : id;
    else if (id === 'showcase') window.location.href = 'showcase.html';
  },

  toHub(tab) { G.state = 'hub'; G.hubTab = tab; },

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
    const aim = seen
      ? { x: h.x + (m.x - HERO.x) / HERO.s, y: h.y + Math.max(90, (m.y - (HERO.y - 110)) / HERO.s / TILT) }
      : { x: h.x - 120, y: h.y + 160 };
    this.acc = Math.min(this.acc + rdt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      G.simTime += STEP;
      h.readInput({ mx: 0, my: 0, aim });
      h.update(STEP);
    }
  },

  draw() {
    const t = G.time;
    const bg = ctx.createLinearGradient(0, 0, 0, VH);
    bg.addColorStop(0, '#02030a'); bg.addColorStop(0.6, '#080a1c'); bg.addColorStop(1, '#0c0a1a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);

    // rising motes
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 60; i++) {
      const x = (i * 137.5 + t * (5 + i % 5 * 3)) % VW, y = VH - ((i * 71.3 + t * (12 + i % 7 * 5)) % VH);
      glow(ctx, x, y, 2 + i % 4, i % 3 ? '#3f6cff' : '#8a6cff', 0.45);
    }
    ctx.restore();

    // the gate behind the hero, and the floor it lights
    drawPortal(ctx, HERO.x, HERO.y - 215, 235, '#3f8cff', t * 0.6);
    const fl = ctx.createRadialGradient(HERO.x, HERO.y, 0, HERO.x, HERO.y, 520);
    fl.addColorStop(0, 'rgba(70,120,255,0.22)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(HERO.x, HERO.y); ctx.scale(1, 0.22);
    ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(0, 0, 520, 0, TAU); ctx.fill();
    ctx.restore();

    for (let i = 0; i < SOLDIERS.length; i++) {
      const [dx, y, s, delay] = SOLDIERS[i];
      drawRisingShadow(HERO.x + dx, y, s, t, clamp((this.t - delay) / 0.9, 0, 1), i);
    }

    // hero
    const h = this.hero;
    if (h) {
      const J = h.rig.lerpJ(clamp(this.acc / STEP, 0, 1));
      if (J) {
        ctx.save();
        ctx.translate(HERO.x, HERO.y); ctx.scale(HERO.s, HERO.s); ctx.translate(-J.root.x, -J.root.y * TILT);
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath(); ctx.ellipse(J.root.x, J.root.y * TILT, 22, 8, 0, 0, TAU); ctx.fill();
        renderBiped(ctx, J, G.settings.style, { scale: view.s * HERO.s });
        ctx.restore();
      }
    }
    ctx.drawImage(vignette, 0, 0);

    // logo
    const lk = easeOut(clamp(this.t / 1.2, 0, 1));
    ctx.globalAlpha = lk;
    txt('GRAVECALLER', 84 - (1 - lk) * 30, 176, 66, '#ffffff', 'left', 800, 12);
    ctx.fillStyle = 'rgba(63,156,255,0.75)'; ctx.fillRect(86, 196, 560 * lk, 2);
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
    txt('W / S OR ARROWS TO CHOOSE   ·   ENTER TO SELECT', 86, 640, 11, 'rgba(180,205,255,0.5)', 'left', 600, 2);

    if (this.panel === 'controls') drawControlsPanel(520, 70, 710, 580);
    else if (this.panel === 'options') drawOptionsPanel(520, 70, 710, 580);

    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${this.fade})`; ctx.fillRect(0, 0, VW, VH); }
  },
};

// A shadow soldier rising out of the floor: a dark armoured silhouette with violet eyes and smoke.
// k is how far it has risen (0 hidden, 1 standing).
function drawRisingShadow(x, y, s, t, k, seed) {
  if (k <= 0) return;
  const rise = (1 - easeOut(k)) * 110;
  const sway = Math.sin(t * 1.3 + seed * 1.7) * 1.5;
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);

  // smoke pooling at the feet
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glow(ctx, 0, -6, 70, '#4a2cff', 0.22 * k);
  for (let i = 0; i < 4; i++) {
    const a = t * 0.8 + i * 1.6 + seed;
    glow(ctx, Math.cos(a) * 26, -10 - ((t * 22 + i * 19 + seed * 7) % 70), 14, '#6a4cff', 0.18 * k);
  }
  ctx.restore();

  ctx.beginPath(); ctx.rect(-80, -220, 160, 220); ctx.clip();   // below the floor stays hidden
  ctx.translate(sway, rise);
  ctx.fillStyle = '#05040c';
  ctx.strokeStyle = 'rgba(120,90,255,0.55)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  // pauldrons, chest tapering into a ragged cloak
  ctx.moveTo(-30, -112); ctx.lineTo(-18, -122); ctx.lineTo(18, -122); ctx.lineTo(30, -112);
  ctx.lineTo(24, -70); ctx.lineTo(28, -20); ctx.lineTo(20, 0); ctx.lineTo(10, -8); ctx.lineTo(0, 0);
  ctx.lineTo(-10, -8); ctx.lineTo(-20, 0); ctx.lineTo(-28, -20); ctx.lineTo(-24, -70);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // helmet with a crest
  ctx.beginPath();
  ctx.moveTo(-11, -126); ctx.lineTo(-12, -142); ctx.lineTo(-4, -152); ctx.lineTo(0, -164);
  ctx.lineTo(4, -152); ctx.lineTo(12, -142); ctx.lineTo(11, -126); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // a blade held point-down
  ctx.fillStyle = '#0b0918';
  ctx.fillRect(30, -96, 4, 80); ctx.fillRect(24, -100, 16, 4);

  ctx.globalCompositeOperation = 'lighter';
  const eye = (0.75 + Math.sin(t * 2.2 + seed) * 0.25) * k;
  glow(ctx, -4.5, -138, 7, '#b090ff', eye); glow(ctx, 4.5, -138, 7, '#b090ff', eye);
  glow(ctx, -4.5, -138, 2.5, '#ffffff', eye); glow(ctx, 4.5, -138, 2.5, '#ffffff', eye);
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
  txt('Changes the look of every character. Close this panel to see the hero in it,', x + 60, y + 214, 13, 'rgba(215,232,255,0.85)', 'left', 600, 0.5);
  txt('or compare both styles side by side, in slow motion, on the showcase page.', x + 60, y + 234, 13, 'rgba(215,232,255,0.85)', 'left', 600, 0.5);
  if (btn(x + 60, y + 256, 280, 40, 'OPEN THE SHOWCASE', { size: 12 })) window.location.href = 'showcase.html';

  txt('BUILD', x + 60, y + 350, 14, '#7fe0ff', 'left', 800, 3);
  txt(`Version ${GAME_VERSION}  ·  ${BUILD_NAME}`, x + 60, y + 378, 13, 'rgba(215,232,255,0.85)', 'left', 600, 0.5);
  txt('Progress saves in this browser automatically.', x + 60, y + 400, 13, 'rgba(215,232,255,0.85)', 'left', 600, 0.5);

  if (btn(x + w - 200, y + h - 62, 150, 34, 'CLOSE', { size: 12 })) Title.panel = null;
}

// Bottom-right corner on every screen. Dimmer during a run so it never competes with the fight.
function drawVersion() {
  const a = G.state === 'run' ? 0.3 : 0.6;
  txt(`v${GAME_VERSION}  ·  ${BUILD_NAME.toUpperCase()}`, VW - 16, VH - 14, 11, `rgba(180,205,255,${a})`, 'right', 600, 2);
}
