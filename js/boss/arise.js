'use strict';
// Arise: raising a boss once it is dead. The first time is a chance, shown before he tries; after that a
// cleaner kill always raises the shadow's grade. Numbers: docs/plan/05-progression-gear-jobs.md.
//
// What happens is decided and saved as the boss dies, so closing the game can't change it. The scene
// only shows it. A win and a loss look the same until the last moment.

// dom: for each point of Dominance. feat: for each of the boss's feats. grudge: for each time it has
// refused. (Each boss's own chance is its will, in BOSSES.)
const ARISE = { dom: 0.3, feat: 3, grudge: 15 };

// The chance, and what it is made of.
function ariseOdds(s, type, dom) {
  const parts = [
    ['WILL', BOSSES[type].will],
    ['DOMINANCE', Math.round(dom * ARISE.dom)],
    ['FEATS', featsOf(type).filter(f => s.feats[f.id]).length * ARISE.feat],
    ['GRUDGE', (s.grudge[type] || 0) * ARISE.grudge],
    ...(wears('candle') ? [['CANDLE', GEAR.candle.arise]] : []),
  ];
  return { parts, total: Math.min(100, parts.reduce((a, p) => a + p[1], 0)) };
}

// Call it once, as the boss dies and after its feats are given. odds is null if there is no chance in
// it: he already has this shadow. gift: what rises instead, the first time he ever tries and fails.
function settleArise(s, type, dom) {
  const owned = s.shadows.find(x => x.type === type), first = !s.ariseUnlocked;
  s.ariseUnlocked = true;
  if (first) { equipNew(s, 'grave'); addNews(s, 'grave'); }
  if (owned) {
    const improved = dom.grade > owned.grade;
    if (improved) s.owed.push({ type, grade: dom.grade });
    return { odds: null, won: improved, gift: null };
  }
  const odds = ariseOdds(s, type, dom.total), won = Math.random() * 100 < odds.total, gift = !won && first ? 'fangling' : null;
  if (won) s.owed.push({ type, grade: dom.grade });
  else {
    s.grudge[type] = (s.grudge[type] || 0) + 1;
    if (gift) s.owed.push({ type: gift, grade: 0 });
  }
  return { odds, won, gift };
}

// Gives him a shadow he is owed. A boss's leads, and as many of the others as still fit stay with it.
function claimShadow(s, o) {
  const boss = !!SHADOW_DEFS[o.type].boss;
  s.owed = s.owed.filter(q => q.type !== o.type);
  let sh = boss && s.shadows.find(x => x.type === o.type);
  if (sh) sh.grade = Math.max(sh.grade, o.grade);
  else { sh = { type: o.type, grade: o.grade, deployed: false, level: 1, xp: 0 }; s.shadows.push(sh); }
  if (boss) delete s.grudge[o.type];
  if (!sh.deployed) {
    if (boss) { sh.deployed = true; fixSquad(s, sh); } else deployShadow(s, sh);
  }
  return sh;
}

// The game was closed before he raised them: they are waiting for him.
function fixArise(s) {
  if (!s.grudge || typeof s.grudge !== 'object' || Array.isArray(s.grudge)) s.grudge = {};
  for (const id in s.grudge) if (!BOSSES[id] || !(s.grudge[id] > 0)) delete s.grudge[id];
  s.owed = (Array.isArray(s.owed) ? s.owed : []).filter(o => o && SHADOW_DEFS[o.type] && GRADES[o.grade]);
  for (const o of [...s.owed]) {
    claimShadow(s, o);
    G.toast = { text: `${SHADOW_DEFS[o.type].name.toUpperCase()}'S SHADOW WAS WAITING FOR YOU`, t: 6 };
  }
}

// ---------------------------------------------------------------- the scene

// Each boss's own scene runs on a clock (its ariseStep and drawArise): black flame climbs the body, the
// shadow starts to come out of it at 2.2, and it is free at 3.7. When it is fought over, that clock is
// pulled forward and dragged back: twice he nearly has it, and the third time it hangs there.
const FIGHT = { fire: 1.5, from: 2.2, pulls: [{ t: 0.8, to: 2.46 }, { t: 0.9, to: 2.64 }], last: 0.5, top: 2.85, hold: 0.6, gone: 0.16, end: 4.1, gift: 2.5, giftEnd: 5.6 };
FIGHT.turn = FIGHT.fire + FIGHT.pulls.reduce((a, p) => a + p.t, 0) + FIGHT.last + FIGHT.hold;   // the moment it is settled

// Where the boss's clock is at t, and how hard he is pulling (0 to 1).
function ariseClock(c) {
  let t = c.t;
  if (c.kind === 'sure') return { k: t, pull: smooth(clamp(t / 0.8, 0, 1)) * (t < 3.6 ? 0.6 : 0) };
  if (t < FIGHT.fire) return { k: t / FIGHT.fire * FIGHT.from, pull: smooth(clamp((t - 0.7) / 0.6, 0, 1)) * 0.3 };
  t -= FIGHT.fire;
  for (const p of FIGHT.pulls) {
    if (t < p.t) { const q = t / p.t, up = q < 0.55 ? easeOut(q / 0.55) : 1 - easeIn((q - 0.55) / 0.45); return { k: lerp(FIGHT.from, p.to, up), pull: 0.3 + 0.6 * up }; }
    t -= p.t;
  }
  if (t < FIGHT.last) { const up = easeOut(t / FIGHT.last); return { k: lerp(FIGHT.from, FIGHT.top, up), pull: 0.3 + 0.7 * up }; }
  t -= FIGHT.last;
  if (t < FIGHT.hold) return { k: FIGHT.top, pull: 1 };
  t -= FIGHT.hold;
  if (c.kind === 'won') return { k: FIGHT.top + t, pull: t < 0.6 ? 1 - t / 0.6 : 0 };
  return { k: t < FIGHT.gone ? lerp(FIGHT.top, 0, t / FIGHT.gone) : 0, pull: 0 };
}

// Room to frame them in between the word and the box under them (screen px), and how tall a boss stands
// once it has risen (ground units).
const SHOT = { top: 192, bottom: 512, tall: 215, foot: 30 };

function startCine() {
  const res = G.results, p = G.player, b = G.boss;
  G.sub = 'cine';
  G.cine = { t: 0, did: {}, acc: 0, kind: !res.odds ? 'sure' : res.won ? 'won' : 'lost', tones: bossInfo().tones };
  p.kx = p.ky = 0; p.gest = null;
  // where he stands to do it: to one side of the body, where it can't hide him and both fit in the shot
  const dx = p.x - b.x, side = Math.abs(dx) > 1 ? Math.sign(dx) : b.x > PIT.cx ? -1 : 1, lean = clamp(Math.atan2(p.y - b.y, Math.abs(dx)), -0.45, 0.4), d = clamp(dist(p, b), 150, 230);
  const spot = side => { const q = { x: b.x + Math.cos(lean) * d * side, y: b.y + Math.sin(lean) * d, r: p.r }; keepInRoom(q); return q; };
  const s = G.cine.spot = [spot(side), spot(-side)].sort((u, v) => (dist(u, b) < 120) - (dist(v, b) < 120))[0];   // (the other side, if a wall is in the way)
  // too far off to get there in time: cut to him already on his way
  if (dist(p, s) > 320) {
    const q = { x: s.x + Math.sign(s.x - b.x) * 160, y: s.y, r: p.r }; keepInRoom(q);
    p.place(q.x, q.y, angTo(q, b));
    Cam.snap(scrX(lerp(b.x, s.x, 0.3), 0), scrY(0, lerp(b.y, s.y, 0.3), 70), BASE_ZOOM * 1.25);
    G.fade = 1;
  }
  Sfx.play(res.odds ? 'ariseCall' : 'arise');
}

// The hunter, who goes to his spot, then holds out his hand over the body. The world stays still.
function stepCaller(c, dt, pull) {
  const p = G.player, b = G.boss, f = c.t - FIGHT.turn, far = c.t < 1.3 && !c.there && dist(p, c.spot) > 10, a = angTo(p, c.spot);
  if (!far) c.there = true;
  for (const e of [p, ...(c.wolf ? [c.wolf] : [])]) { e.px = e.x; e.py = e.y; e.pz = e.z || 0; }
  if (c.kind === 'lost' && f > 0) {
    if (f > 0.4 && f < 1.9) p.gest = { id: 'kneel', t: 1 };
    else if (p.gest && p.gest.t > 0.18) p.gest.t = 0.18;
  } else if (c.kind !== 'sure' && f > -0.1 && f < 1.5 || c.kind === 'sure' && c.t > 3.6) p.gest = { id: 'raise', t: 1 };
  else if (!far && pull > 0.02) p.gest = { id: pull > 0.6 ? 'haul' : 'call', t: 1 };
  G.lockInput = false;
  p.readInput({ mx: far ? Math.cos(a) : 0, my: far ? Math.sin(a) : 0, aim: { x: b.x, y: b.y }, held: [] });
  p.update(dt);
  G.lockInput = true;
  if (c.wolf) c.wolf.update(dt);
}

function updateCine(rdt) {
  const c = G.cine, b = G.boss, p = G.player, s = G.save, res = G.results;
  const once = k => !c.did[k] && (c.did[k] = true);
  c.t += rdt;
  const { k, pull } = ariseClock(c), f = c.kind === 'sure' ? -9 : c.t - FIGHT.turn, [hot, pale] = c.tones;
  c.k = k; c.pull = pull;
  // on both of them, and closer the harder he pulls
  // (and on the hunter, once it is lost)
  const mid = c.kind !== 'lost' ? 0.3 : lerp(0.3, 0.9, smooth(clamp((f - 1) / 1.2, 0, 1))), reach = f > 1 ? 1 : Math.min(1, 300 / Math.max(1, dist(b, p)));
  const at = { x: lerp(b.x, p.x, mid * reach), y: lerp(b.y, p.y, mid * reach) };
  // once it rises, both of them fit between the word and the box. (Here the camera can
  // go past the top and bottom of the room.)
  const fit = smooth(clamp((k - 2.9) / 0.9, 0, 1)), z = BASE_ZOOM * lerp(1.25 + (c.kind === 'sure' ? 0 : pull * 0.12), 1.1, fit);
  const all = (scrY(b.x, b.y, SHOT.tall) + Math.max(scrY(b.x, b.y), scrY(p.x, p.y)) + SHOT.foot) / 2 + (VH - SHOT.top - SHOT.bottom) / 2 / z;
  Cam.update(rdt, scrX(at.x, at.y), lerp(scrY(at.x, at.y, 84), all, fit), z, G.room, true);
  for (c.acc += rdt; c.acc >= STEP; c.acc -= STEP) stepCaller(c, STEP, pull);
  b.ariseStep(k, rdt);

  if (c.kind !== 'sure') {
    // each pull, and then the strain of the last
    let t0 = FIGHT.fire;
    FIGHT.pulls.forEach((q, i) => {
      if (c.t > t0 && once('pull' + i)) { Sfx.play('arisePull', i); Cam.shake(6 + i * 3, 0.3); Cam.punch(0.03); shadeBurst(b.x, b.y, 10, 90, b.r); }
      if (c.t > t0 + q.t * 0.78 && once('back' + i)) { Sfx.play('ariseDrag', i); Cam.shake(5, 0.25); FX.dust(b.x, b.y, 10, null, { speed: 180 }); }
      t0 += q.t;
    });
    if (c.t > t0 && once('last')) { Sfx.play('arisePull', 2); Cam.shake(14, 1.1); Cam.punch(0.04); shadeBurst(b.x, b.y, 16, 120, b.r * 1.2); }
    if (pull > 0.5 && Math.random() < rdt * 40 * pull) FX.bit(b.x + rand(-b.r, b.r), b.y + rand(-b.r, b.r) * 0.6, { z: rand(2, 30), vz: rand(120, 320) * pull, grav: -40, life: rand(0.4, 0.8), cols: ['#f4ecff', '#8a6cff', '#2a1478'] });
  }

  if (c.kind === 'lost') {
    if (f > 0 && once('break')) {
      // it tears itself back, and the line whips home to his hand
      Sfx.play('ariseBreak'); Cam.shake(26, 0.7); Cam.punch(-0.07);
      FX.ring(b.x, b.y, 20, 520, hot, 0.8, 14); FX.ring(b.x, b.y, 10, 260, pale, 0.5, 6);
      FX.crack(b.x, b.y, 130);
      FX.bitBurst(b.x, b.y, 50, 50, { speed: 620, up: 420, life: 0.9, cols: ['#ffffff', pale, hot] });
      FX.flames.forEach(q => { q.life = Math.min(q.life, 0.18); });
      const a = angTo(b, p), h = p.rig.spr && p.rig.spr.hand;
      if (h) FX.bitBurst(p.x + h.x / ART_S, p.y, -h.y / ART_S, 26, { ang: a, spread: 0.9, speed: 480, up: 260, life: 0.7, cols: ['#ffffff', '#b49cff', hot] });
      p.kx = Math.cos(a) * 620; p.ky = Math.sin(a) * 620; p.gest = null;
      p.hurtFwd = false; p.hurtFlash = 0.42;
      FX.dust(p.x, p.y, 8, a, { speed: 200 });
    }
    if (f > 0.5 && once('knee')) Sfx.play('thud', 0.7);
    // what is left of it goes up in its own colours, out of his reach
    if (f > 0.9 && once('ash')) Sfx.play('ariseAsh');
    if (f > 0.9 && f < 2.3) {
      const gone = (f - 0.9) / 1.4;
      for (c.ash = (c.ash || 0) + rdt * 130 * (1 - gone * 0.6); c.ash > 1; c.ash--) {
        const a = rand(TAU), r = rand(0, b.r * 1.2);
        FX.bit(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r * 0.7, { z: rand(4, 70), vx: rand(-30, 30), vz: rand(60, 210), grav: -60, drag: 0.8, life: rand(0.7, 1.5), n: Math.random() < 0.3 ? 2 : 1, cols: Math.random() < 0.4 ? [pale, hot, c.tones[2]] : ['#b8b2b0', '#6a6468', '#2c282e'] });
      }
    }
    if (f > 1.5 && once('mark')) { Sfx.play('ariseMark'); Cam.shake(6, 0.2); }
    // the first time, something smaller answers him instead
    if (res.gift && f > FIGHT.gift && once('gift')) {
      const sh = claimShadow(s, { type: res.gift, grade: 0 }), q = { x: p.x + (p.x > PIT.cx ? -1 : 1) * 118, y: p.y + 14, r: 24 };   // beside him, towards the middle
      keepInRoom(q);
      const w = c.wolf = makeMob(res.gift, q.x, q.y, 'ally', 0);
      bindShadow(w, sh);
      w.pickTarget = () => null; w.home = { x: q.x, y: q.y };
      w.ang = w.rig.ang = w.lastAng = angTo(q, p); w.rig.reset(q.x, q.y, w.ang);
      G.allies.push(w);
      Sfx.play('soul'); Sfx.play('reform'); shadeBurst(q.x, q.y, 22, 90, 26);
      FX.ring(q.x, q.y, 10, 150, '#8a6cff', 0.6, 8);
      writeSave();
    }
    if (f > (res.gift ? FIGHT.giftEnd : FIGHT.end)) G.sub = 'results';
    return;
  }

  if (c.kind === 'won' && f > 0 && once('won')) {
    Sfx.play('arise'); Cam.shake(18, 0.6); Cam.punch(0.06);
    FX.ring(b.x, b.y, 20, 420, '#b49cff', 0.7, 12); shadeBurst(b.x, b.y, 34, 170, b.r * 1.4);
    FX.bitBurst(b.x, b.y, 60, 40, { speed: 520, up: 460, life: 0.9, cols: ['#ffffff', '#b49cff', '#4a24c0'] });
  }
  if (k > 3.7 && once('howl')) {
    bossInfo().rise(b); Cam.shake(20, 0.6);
    FX.ring(b.x, b.y, 40, 700, '#8a6cff', 1, 14);
    FX.burst(b.x, b.y, 70, '#8a6cff', { speed: 700, life: 1.1, size: 14, up: 300 });
    claimShadow(s, { type: b.type, grade: res.dom.grade });
    writeSave();
  }
  if (k > 5.2) G.sub = 'results';
}

// The line from his hand into the body: black fire, violet at its edges. It hangs loose, then pulls tight.
function drawTether(g, c) {
  const p = G.player, h = p.rig.spr && p.rig.spr.hand, b = G.boss;
  if (!h || c.pull < 0.02) return;
  const L = PixLayer.begin(g), ax = Math.round(scrX(p.x, p.y) * ART_S) + h.x, ay = Math.round(scrY(p.x, p.y, p.z) * ART_S) + h.y, bx = scrX(b.x, b.y) * ART_S, by = scrY(b.x, b.y, 34) * ART_S;
  const n = Math.ceil(Math.hypot(bx - ax, by - ay)), out = clamp(c.t / 1.1, 0, 1), sag = (1 - c.pull) * 16, wave = 1 + (1 - c.pull) * 2.4, T = Math.floor(G.time * 30);
  const core = PK('#05030f'), deep = PK('#2a1478'), lit = PK('#8a6cff'), hot = PK('#e4d8ff');
  for (let i = 0; i <= n * out; i++) {
    const k = i / n, w = Math.sin(Math.PI * k);
    const X = Math.round(lerp(ax, bx, k)), Y = Math.round(lerp(ay, by, k) + w * sag + Math.sin(k * 15 - G.time * 11) * wave * w + (c.pull > 0.95 ? hash2(i, T) * 1.6 - 0.8 : 0));
    const r = hash2(i * 3, T), fat = 1 + Math.round(w * 1.2 + c.pull * 0.6);
    L.row(X - 1, Y - fat, 3, deep); L.row(X - 1, Y + fat, 3, deep);
    for (let y = 1 - fat; y < fat; y++) L.row(X - 1, Y + y, 3, core);
    if (r < 0.34) { L.dot(X, Y - fat - 1, lit); if (r < 0.14) L.dot(X, Y - fat - 2, lit); if (r < 0.05) L.dot(X, Y - fat - 3, hot); }
    if (c.pull > 0.6 && (i + T) % 14 < 2) L.dot(X, Y, hot);
  }
  L.end();
}

function drawCineScene() {
  const b = G.boss, p = G.player, c = G.cine, f = c.kind === 'lost' ? c.t - FIGHT.turn : -9, k = c.k === undefined ? 0 : c.k, pull = c.pull || 0;
  for (const e of [b, p, ...(c.wolf ? [c.wolf] : [])]) e.lit = {};
  inScene(() => {
    // the room falls away into the dark around them, and comes back if he loses it
    drawRoomPix(ctx, G.room);
    const dark = Math.min(0.75, c.t * 1.5) * (f > 0 ? 1 - 0.55 * smooth(clamp((f - 0.5) / 1.6, 0, 1)) : 1);
    Light.amb = [0.3, 0.24, 0.6].map(v => v * (1 - dark));
    if (f > 0) Light.amb = Light.amb.map((v, i) => Math.min(1, v + hexRGB(c.tones[0])[i] / 255 * 0.8 * Math.exp(-f * 5)));
    Light.list = [];
    Light.apply(ctx);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    onGround(ctx, b.x, b.y, () => {
      if (f < 0) glow(ctx, 0, 0, 260 + pull * 60, '#6a4cff', clamp(c.t / 0.6, 0, 1) * (0.5 + pull * 0.2));
      else glow(ctx, 0, 0, 300, c.tones[0], 0.7 * Math.exp(-f * 1.4));
    });
    ctx.restore();
    // the corpse, the black flame climbing it, then the shadow standing up out of it
    const body = () => {
      b.corpseFade = f > 0.9 ? 1 - smooth(clamp((f - 0.9) / 1.4, 0, 1)) : 1 - clamp((k - FIGHT.from) / 0.5, 0, 1);
      b.draw(ctx, 1);
      // while it is fought over, the shadow is dragged up towards him and shakes
      const px = 1 / ART_S, tug = c.kind === 'sure' || k > FIGHT.top ? 0 : clamp((k - FIGHT.from) / (FIGHT.top - FIGHT.from), 0, 1), sh = tug > 0.1 ? Math.round((hash2(Math.floor(G.time * 40), 7) - 0.5) * (1 + pull * 3.4)) : 0;
      ctx.save();
      ctx.translate((Math.round(Math.sign(scrX(p.x, p.y) - scrX(b.x, b.y)) * tug * 4) + sh) * px, -Math.round(tug * 5) * px);
      b.drawArise(ctx, k);
      ctx.restore();
    };
    const order = [[b.y, body], [p.y, () => p.draw(ctx, 1)], ...(c.wolf ? [[c.wolf.y, () => c.wolf.draw(ctx, 1)]] : [])];
    for (const q of order.sort((u, v) => u[0] - v[0])) q[1]();
    drawTether(ctx, c);
    Lens.chunky(g => { FX.drawFlames(g); FX.drawSlashes(g, G.settings.style); });
    // it looks at him once more before it goes
    if (f > 0.1 && f < 1.7 && b.rig.J) {
      const e = b.rig.J.head || b.rig.J.O, a = smooth(clamp((f - 0.1) / 0.3, 0, 1)) * (1 - smooth(clamp((f - 1.1) / 0.6, 0, 1)));
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(ctx, scrX(e.x, e.y), scrY(e.x, e.y, e.u), 46 + 6 * Math.sin(c.t * 30), c.tones[0], a * 0.9);
      ctx.restore();
    }
    FX.draw(ctx);
  });
}

// The word, broken into pieces that fall away. q: seconds since it broke.
function drawShattered(q) {
  const x = VW / 2, y = 154, w = 430, cols = 9, step = UI_S > 0 ? 1 / UI_S : 1, snap = v => Math.round(v / step) * step;
  for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) {
    const r = hash2(i, j + 3), r2 = hash2(i + 9, j), late = Math.max(0, q - r * 0.14), x0 = x - w / 2 + i * w / cols, y0 = y - 66 + j * 56;
    const dx = snap((i - (cols - 1) / 2) * late * (40 + 60 * r) + (r2 - 0.5) * 12 * Math.min(1, q * 20)), dy = snap(-90 * r2 * late + 520 * late * late);
    ctx.save();
    ctx.globalAlpha *= clamp((1.1 - q) / 0.4, 0, 1);
    ctx.translate(dx, dy);
    // a slanted cut between each piece and the next
    const s0 = (hash2(i, 5) - 0.5) * 26, s1 = (hash2(i + 1, 5) - 0.5) * 26;
    ctx.beginPath(); ctx.moveTo(x0 + (j ? s0 : -s0), y0); ctx.lineTo(x0 + w / cols + (j ? s1 : -s1), y0); ctx.lineTo(x0 + w / cols + (j ? -s1 : s1), y0 + 56); ctx.lineTo(x0 + (j ? -s0 : s0), y0 + 56); ctx.closePath(); ctx.clip();
    txt('ARISE', x, y + 30, 96, q < 0.08 ? '#ffffff' : '#8f86b4', 'center', 800, 28, '#2a1478');
    ctx.restore();
  }
}

// One scar for each time a boss has refused, in its own colour. Returns how wide they all are.
const scarArt = (hot, pale) => uiArt(`scar${hot}${pale}`, 9, 15, (R, g) => {
  const line = [[7, 0, 1], [6, 1, 2], [5, 2, 3], [5, 3, 3], [4, 4, 3], [4, 5, 3], [3, 6, 4], [3, 7, 3], [2, 8, 4], [2, 9, 3], [2, 10, 3], [1, 11, 3], [1, 12, 2], [1, 13, 1]];
  for (const [x, y, w] of line) R(x - 1, y, w + 2, 2, '#05030c');
  for (const [x, y, w] of line) { R(x, y, w, 1, hot); if (w > 2) R(x + 1, y, 1, 1, pale); }
});
function drawScars(type, n, cx, y, fresh = 0) {
  const [hot, pale] = BOSSES[type].tones, art = scarArt(hot, pale), gap = 20, w = n * gap;
  for (let i = 0; i < n; i++) {
    const a = ctx.globalAlpha;
    if (i === n - 1) ctx.globalAlpha = a * (1 - fresh);
    stamp(art, cx - w / 2 + i * gap, y);
    ctx.globalAlpha = a;
  }
  return w;
}

function drawCine() {
  const c = G.cine, k = c.k || 0, f = c.kind === 'sure' ? -9 : c.t - FIGHT.turn, res = G.results;
  withCam(() => FX.drawTexts(ctx));
  letterbox(70);
  // the word: it comes and goes as he pulls, and lands when the shadow is free, or breaks
  if (c.kind === 'lost' && f > 0) { if (f < 1.1) drawShattered(f); }
  else if (c.kind !== 'sure' && c.t > FIGHT.fire && k <= FIGHT.top) {
    const a = clamp((c.pull - 0.3) / 0.7, 0, 1);
    ctx.save();
    ctx.globalAlpha = Math.ceil(a * 6) / 6 * 0.85;
    txt('ARISE', VW / 2, 184, 96, a > 0.95 && Math.sin(c.t * 60) > 0 ? '#e4d8ff' : '#8f86b4', 'center', 800, 28, '#2a1478');
    ctx.restore();
  } else if (k > 3.6 && k < 5.2) {
    const q = easeOut(clamp((k - 3.6) / 0.4, 0, 1)), out = clamp((5.2 - k) / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = q * out;
    ctx.translate(VW / 2, 154); ctx.scale(2.2 - q * 1.2, 2.2 - q * 1.2);
    txt('ARISE', 0, 30, 96, '#ffffff', 'center', 800, 28, '#7a5cff');
    ctx.restore();
  }
  if (c.kind === 'lost') {
    if (f < 1.5) return;
    ctx.globalAlpha = clamp((f - 1.5) / 0.3, 0, 1);
    const n = G.save.grudge[G.boss.type] || 1, wolf = res.gift && f > FIGHT.gift + 0.6;
    panel(VW / 2 - 290, 520, 580, 96);
    if (wolf) {
      txt(`A ${SHADOW_DEFS[res.gift].name.toUpperCase()} ANSWERS INSTEAD`, VW / 2, 558, 17, '#cfeaff', 'center', 700, 4);
      txt('YOU CAN NOW RAISE THE SOULS ENEMIES LEAVE', VW / 2, 590, 13, '#b49cff', 'center', 700, 2);
    } else {
      txt(`${bossInfo().name.toUpperCase()} REFUSES TO RISE`, VW / 2, 556, 17, '#cfeaff', 'center', 700, 4);
      const w = drawScars(G.boss.type, n, VW / 2 - 64, 572, 1 - clamp((f - 1.6) / 0.25, 0, 1));
      txt(`GRUDGE  +${n * ARISE.grudge}%`, VW / 2 - 50 + w / 2, 594, 14, c.tones[1], 'left', 800, 2);
    }
    ctx.globalAlpha = 1;
    return;
  }
  if (k > 4.2) {
    const g = res.dom.grade;
    ctx.globalAlpha = clamp((k - 4.2) / 0.4, 0, 1);
    panel(VW / 2 - 290, 520, 580, 96);
    txt(`${bossInfo().name.toUpperCase()} HAS BECOME YOUR SHADOW`, VW / 2, 558, 17, '#cfeaff', 'center', 700, 4);
    txt(`${GRADES[g].toUpperCase()} GRADE CHAMPION   -   BOND: ${BONDS[G.boss.type].name.toUpperCase()}`, VW / 2, 590, 14, GRADE_COL[g], 'center', 800, 3);
    ctx.globalAlpha = 1;
  }
}

// Before he tries: the chance and what makes it up, or that it is certain.
function drawArisePrompt() {
  const res = G.results, O = res.odds, name = bossInfo().name.toUpperCase();
  if (!O) {
    panel(VW / 2 - 300, 470, 600, 150);
    txt(`${name}'S SHADOW CAN RISE HIGHER`, VW / 2, 510, 16, '#cfeaff', 'center', 700, 3);
    txt(`DOMINANCE ${res.dom.total}  -  ${GRADES[res.dom.grade].toUpperCase()} GRADE`, VW / 2, 540, 15, GRADE_COL[res.dom.grade], 'center', 800, 3);
  } else {
    const x = VW / 2 - 330, y = 388, w = 660;
    panel(x, y, w, 232);
    txt(`THE SHADOW OF ${name}`, VW / 2, y + 36, 16, '#cfeaff', 'center', 700, 3);
    txt(`${O.total}%`, x + 112, y + 112, 46, O.total >= 70 ? '#8ff0ff' : O.total >= 40 ? '#ffffff' : '#ffb48a', 'center', 800, 2);
    txt('CHANCE', x + 112, y + 138, 11, 'rgba(180,210,255,0.8)', 'center', 700, 3);
    O.parts.forEach((q, i) => {
      const cx = x + 222 + (i % 2) * 212, cy = y + (O.parts.length > 4 ? 72 : 82) + Math.floor(i / 2) * (O.parts.length > 4 ? 29 : 36);
      txt(q[0], cx, cy, 12, q[1] ? '#cfe2ff' : 'rgba(160,180,210,0.5)', 'left', 700, 2);
      txt(`+${q[1]}`, cx + 186, cy, 16, q[1] ? '#ffffff' : 'rgba(160,180,210,0.5)', 'right', 800, 1);
    });
    txt(`${GRADES[res.dom.grade].toUpperCase()} GRADE IF IT RISES`, x + 222, y + (O.parts.length > 4 ? 160 : 148), 12, GRADE_COL[res.dom.grade], 'left', 700, 2);
  }
  txt('HOLD  [F]', VW / 2, 586, 24, '#ffffff', 'center', 800, 8);
  bar(VW / 2 - 120, 598, 240, 6, G.hold, '#b49cff');
}
