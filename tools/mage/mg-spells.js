'use strict';
// The Archmage, effects pass 2 (docs/plan/18 section 5b). The user (2026-12-07): "form 1 and form 2 are basically the
// same and for a mage, he has no reach. I want WAY more magic ... ice magic, mage hands, frozen tundra ... the second
// form should mix magic with physical! And a huge bump on the vfx."
//
// Act 1 is now a pure ice caster who reaches the whole hall: every staff blow freezes, and new spells (Archive Hands,
// Hailfall, Glacier Line, Winter Orb) reach the far wall. The Long Spell becomes the Frozen Tundra.
// Act 2 is claws and blade mixed with black ice: talons of black ice on the claw, a rimed blade, every blow leaves ice
// that bursts after it, and new moves that join a spell to a blow (Puppet Hands, Glacier Breaker, Rime Skate).

// ---- the slash, redrawn bigger, by the recipe: four bands (outline, deep, light, a white leading edge), ragged inside
function mgSlashDraw(L, q) {
  const P = q.pal || MG_ICE1, head = Math.min(1, q.t / q.sweep), burn = clamp((q.t - q.sweep) / (q.life - q.sweep), 0, 1), n = Math.max(10, Math.ceil(Math.abs(q.a1 - q.a0) * q.r * ART_S * 1.4));
  for (let i = 0; i <= n * head; i++) {
    const f = i / n;
    // it burns away from its tail
    if (f < burn * 1.1 - 0.05) continue;
    const a = lerp(q.a0, q.a1, f), lead = clamp(1 - (head - f) * 2.2, 0, 1), thick = Math.max(1.5, Math.sin(Math.PI * Math.pow(f, 0.8)) * q.w * (0.45 + 0.55 * lead) * (1 - burn * 0.5));
    const rag = hash2(i, 7) * thick * 0.35, c = Math.cos(a), s = Math.sin(a), u = q.u + Math.sin(f * Math.PI) * q.tilt;
    const m = Math.ceil((thick - rag) * ART_S * 1.2);
    for (let j = -1; j <= m; j++) {
      const rr = q.r - j / (ART_S * 1.2), k = j / m, [X, Y] = mgScr(q.x + c * rr, q.y + s * rr, u);
      const col = j < 0 || k > 0.92 ? P.ink : k < 0.18 ? P.snow : k < 0.42 ? P.frost : k < 0.72 ? P.ice : P.glac;
      L.dot(X, Y, mgI(col, j < 0 || k > 0.92 ? 0.5 : 1));
    }
  }
}
// sparks: little diamonds with a hot middle that shrink and cool
{
  const over = MgFx.prototype.over;
  MgFx.prototype.slash = function (x, y, u, a0, a1, r, o = {}) { this.slashes.push({ x, y, u, a0, a1, r, w: (o.w || 20) * 1.5, t: 0, life: o.life || 0.42, sweep: o.sweep || 0.1, tilt: o.tilt || 0, pal: this.pal() }); };
  MgFx.prototype.ring = function (x, y, r0, r1, life = 0.5, col = 'blue') { this.nova(x, y, r0, r1, life, { k: 1.25, w: col === 'dust' ? 5 : 7 }); };
}

// ---- helpers for the spells
const mgAt = (p, ang, d, side = 0) => ({ x: p.x + Math.cos(ang) * d - Math.sin(ang) * side, y: p.y + Math.sin(ang) * d + Math.cos(ang) * side });
// a line of spikes racing over the floor, getting taller as it goes
function mgIceRun(T, from, ang, len, o = {}) {
  const st = o.step || 34, n = Math.floor(len / st);
  for (let i = 0; i < n; i++) {
    const p = mgAt(from, ang, (i + 0.6) * st, (hash2(i, 3) - 0.5) * (o.wob ?? 18)), d = (o.delay || 0) + i * (o.dt || 0.035);
    T.fx.spike(p.x, p.y, { delay: d, h: lerp(o.h0 || 30, o.h1 || 80, i / n) * rand(0.8, 1.15), w: o.w || 14, lean: ang + rand(-0.6, 0.6), tilt: rand(0.15, 0.4), strain: o.strain ?? 0.12, hold: (o.hold ?? 0.7) + (n - i) * (o.dt || 0.035) * (o.even ? 1 : 0), end: o.end || 'shatter' });
  }
}
// spikes round a circle, leaning out
function mgSpikeRing(T, p, r, n, o = {}) {
  for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.turn || 0) + rand(-0.12, 0.12); T.fx.spike(p.x + Math.cos(a) * r * rand(0.9, 1.08), p.y + Math.sin(a) * r * rand(0.9, 1.08), { delay: (o.delay || 0) + rand(0, o.spread || 0.05), h: (o.h || 60) * rand(0.75, 1.2), w: o.w || 14, lean: a, tilt: o.tilt || rand(0.25, 0.5), strain: o.strain ?? 0.15, hold: o.hold ?? 0.8 }); }
}
// a big landing: light, nova, frost, cracks, ice flying, mist, the camera kicked
function mgBoom(T, p, r = 100, o = {}) {
  const f = T.fx;
  f.nova(p.x, p.y, 6, r, 0.6); if (o.two !== false) f.nova(p.x, p.y, 4, r * 0.6, 0.45, { w: 5 });
  f.frost(p.x, p.y, r * 1.3, { grow: 0.3, hold: o.hold ?? 2.4 }); f.crack(p.x, p.y, r * 0.9, 11, 2.6);
  f.shatter({ ...p, u: 6 }, 18 * (r / 100), 1.3); f.mist(p, r * 0.6, 5, 1.4); f.flash(p, r * 3.2, 1, 0.5, o.shake ?? 6);
  f.spark({ ...p, u: 6 }, 20, 1.3);
}
// an act 1 staff blow that freezes: the cut, frost along its arc, chips of ice from the stone
function mgIceSweep(T, from, to, r, o = {}) {
  const s = T.stoneAt();
  T.fx.slash(T.x, T.y, Math.max(30, s.u), T.dir + from, T.dir + to, r, { sweep: 0.12, w: 26 });
  T.fx.slash(T.x, T.y, Math.max(24, s.u - 14), T.dir + from * 0.9, T.dir + to * 0.9, r * 0.82, { sweep: 0.14, w: 14, life: 0.36 });
  for (let i = 0; i < 6; i++) { const a = T.dir + lerp(from, to, (i + 0.5) / 6); T.fx.after(i * 0.02, () => T.fx.frost(T.x + Math.cos(a) * r * 0.72, T.y + Math.sin(a) * r * 0.72, r * 0.3, { grow: 0.2, hold: 1.4, ferns: 4 })); }
  T.fx.shatter({ ...s }, 8, 0.8); T.fx.mote(s, 10, { k: 1.2 }); T.fx.flash(mgAhead(T, r * 0.6), r * 2, 0.6, 0.3);
}
// staff cast: light gathers at the stone
const mgGather = (T, n = 16, r = 70) => { T.fx.mote(T.stoneAt(), n, { gather: true, r, life: 0.7 }); T.fx.flash(T.stoneAt(), 160, 0.5, 0.6); };
// a spectral hand rising out of the floor at p and closing (a grab); side = -1 or 1
function mgGrabHand(T, p, side, t0, close, gone, o = {}) {
  const x = p.x + side * (o.gap || 64), y = p.y + (o.dy || 0), r = side < 0 ? 0.45 : -0.45, s = o.s || 70;
  T.fx.hand([
    { t: 0, x, y, u: -20, rot: r * 0.4, curl: 0.1, spread: 0.8, s: s * 0.7, a: 0 },
    { t: t0 + 0.25, x, y, u: 40, rot: r * 0.6, curl: 0, spread: 1, s, a: 1 },
    { t: close - 0.12, x: x - side * 10, y, u: 58, rot: r, curl: 0.05, spread: 1, s, a: 1 },
    { t: close, x: x - side * (o.gap || 64) * 0.55, y, u: 46, rot: r * 1.6, curl: 1, spread: 0, s, a: 1 },
    { t: gone - 0.3, x: x - side * (o.gap || 64) * 0.55, y, u: 46, rot: r * 1.6, curl: 1, spread: 0, s, a: 1 },
    { t: gone, x: x - side * (o.gap || 64) * 0.4, y, u: 70, rot: r, curl: 0.6, spread: 0, s: s * 1.1, a: 0 },
  ], { mirror: side > 0 });
}

// ======================================================================================== act 1: the ice scholar
// (the poses stay from mg-moves.js where a move kept its shape; its events are all new)
const MG1_ARMS_UP = { twist: 0.05, crouch: -1.2, lean: -0.1, hR: { f: 4, s: 14, u: 32 }, hL: { f: 18, s: -26, u: 40 }, wy: 0.2, wp: 1.45, head: 0.28, hot: 1 };
Object.assign(MG_ACTS.sweep1, {
  line: 'Draws the staff back low, then sweeps it across; the arc freezes and spikes break up out of it a moment later.', dur: 2.2,
  ev: [
    [0.01, T => T.fx.warn(mgCone(T, T.dir, 2.6, 230), 0.66, 'sweep')],
    [0.2, T => mgGather(T, 10, 50)],
    [0.66, T => { mgIceSweep(T, 1.3, -1.3, 225); T.fx.warn({ k: 'band', x: T.x, y: T.y, ang: T.dir, span: 2.6, r0: 120, r: 240 }, 0.5, 'sweepIce'); }],
    [0.7, T => { for (let i = 0; i < 9; i++) { const a = T.dir + 1.25 - i * 0.31; T.fx.spike(T.x + Math.cos(a) * rand(140, 220), T.y + Math.sin(a) * rand(140, 220), { delay: 0.12 + i * 0.03, h: rand(46, 74), lean: a, tilt: 0.35, strain: 0.32, hold: 0.7 }); } }],
  ],
});
Object.assign(MG_ACTS.four1, {
  line: 'Two freezing sweeps, a thrust that throws an ice spear down the hall, then the staff raised, its stone flaring blue, and slammed: a crown of ice bursts up round it (the last can be countered).', dur: 4.2,
  ev: [
    [0.01, T => T.fx.warn(mgCone(T, T.dir, 2.4, 215), 0.6, 'four1')],
    [0.6, T => mgIceSweep(T, 1.25, -1.25, 210)],
    [0.66, T => T.fx.warn(mgCone(T, T.dir, 2.4, 215), 0.54, 'four2')],
    [1.18, T => mgIceSweep(T, -1.25, 1.25, 210)],
    [1.25, T => T.fx.warn(mgLane(T.x, T.y, T.dir, 560, 50), 0.62, 'four3')],
    [1.86, T => { const s = T.stoneAt(), e = mgAhead(T, 560); T.fx.spear(s.x, s.y, s.u, e.x, e.y, 10, 0.26, { s: 1.6 }); T.fx.fbeam(s.x, s.y, s.u, mgAhead(T, 200).x, mgAhead(T, 200).y, { w: 5, life: 0.3, u1: 30 }); T.fx.shatter(s, 10, 1); }],
    [2.0, T => { const p = T.at = mgAhead(T, 150, 12); T.fx.warn(mgCircle(p, 120), 1.22, 'four4', { col: 'blue' }); T.fx.warn(mgBand(p, 120, 230), 1.72, 'four4b'); }],
    [2.1, T => mgGather(T, 20, 80)],
    [2.6, T => { mgGather(T, 14, 60); T.fx.blizzard(T.stoneAt().x, T.stoneAt().y, 60, 20, { swirl: 200, life: 0.6 }); }],
    [3.22, T => { const p = T.at; mgBoom(T, p, 130); T.fx.cluster(p.x, p.y, { n: 6, h: 110, w: 22, r: 22, strain: 0.05, hold: 0.9 }); T.fx.column(p.x, p.y, 70, 170, 0.6); }],
    [3.24, T => mgSpikeRing(T, T.at, 175, 16, { delay: 0.2, strain: 0.26, h: 70, hold: 0.8 })],
  ],
});

Object.assign(MG_ACTS.sigil1, {
  line: 'Writes a circle in the air; it appears on the floor under you, far across the hall. Its middle bursts into a crown of ice, then its rim into a ring of spikes.', dur: 3.4,
  ev: [
    [0.1, T => { const p = T.at = T.tgt(400); T.fx.sigil(p.x, p.y, 70, 145, 0.9, 2.35, { spin: 0.6 }); T.fx.warn(mgCircle(p, 70), 1.6, 'sigilIn'); T.fx.warn(mgBand(p, 70, 150), 2.2, 'sigilOut'); T.fx.frost(p.x, p.y, 150, { grow: 1.4, hold: 1.6 }); }],
    [0.2, T => { T.fx.mote(T.hand('L'), 12); T.fx.flash(T.hand('L'), 140, 0.6, 1.2); }],
    [1.0, T => T.fx.blizzard(T.at.x, T.at.y, 120, 30, { swirl: 140, life: 0.7, spread: 0.5 })],
    [1.62, T => { const p = T.at; T.fx.cluster(p.x, p.y, { n: 7, h: 100, w: 20, r: 26, strain: 0.06, hold: 0.7 }); T.fx.column(p.x, p.y, 60, 150, 0.6); T.fx.nova(p.x, p.y, 4, 60, 0.4); T.fx.flash(p, 300, 1, 0.4, 3); T.fx.shatter({ ...p, u: 30 }, 14, 1.2); }],
    [1.98, T => mgSpikeRing(T, T.at, 112, 14, { strain: 0.2, h: 64, tilt: 0.45, hold: 0.6 })],
    [2.3, T => { const p = T.at; T.fx.nova(p.x, p.y, 70, 150, 0.55); T.fx.flash(p, 360, 1, 0.45, 4); T.fx.mist(p, 90, 6); }],
  ],
});

Object.assign(MG_ACTS.lance1, {
  line: 'Points his left hand; the gauntlet gathers cold, then a beam of frost runs the length of the hall and a wall of ice breaks up along it.', dur: 2.8,
  ev: [
    [0.15, T => { const o = mgAhead(T, 26, -6); T.fx.warn(mgLane(o.x, o.y, T.dir, 720, 46), 0.95, 'lance'); }],
    [0.3, T => { T.fx.mote(T.hand('L'), 16, { gather: true, r: 60, life: 0.6 }); T.fx.blizzard(T.hand('L').x, T.hand('L').y, 40, 14, { swirl: 220, life: 0.5 }); }],
    [0.7, T => { T.fx.mote(T.hand('L'), 12, { gather: true, r: 40, life: 0.4 }); T.fx.flash(T.hand('L'), 200, 0.8, 0.5); }],
    [1.1, T => {
      const h = T.hand('L'), e = mgAhead(T, 740, -6);
      T.fx.fbeam(h.x, h.y, h.u, e.x, e.y, { w: 8, life: 0.9, u1: 10 }); T.fx.flash(h, 260, 1, 0.4, 4); T.fx.nova(h.x, h.y, 2, 30, 0.3);
      mgIceRun(T, mgAhead(T, 40, -6), T.dir, 700, { delay: 0.05, dt: 0.022, h0: 40, h1: 74, step: 30, wob: 26, hold: 0.9, strain: 0.08, even: true });
      T.fx.after(0.1, () => mgBoom(T, e, 70, { shake: 0 }));
    }],
  ],
});

Object.assign(MG_ACTS.pages1, {
  line: 'Opens his hand over the book; pages rise off it and freeze into blades, and they fly down the hall in lanes, one lane after another.', dur: 4.0,
  ev: [
    [0.3, T => { const h = T.hand('L'); T.fx.mote(h, 14); T.fx.flash(h, 160, 0.6, 1.4); for (let i = 0; i < 14; i++) T.fx.page(h.x + rand(-26, 26), h.y + rand(-26, 26), 10, h.x + rand(-40, 40), h.y + rand(-40, 40), 80 + rand(40), 0.6, i * 0.04); }],
    ...mgLaneAng.map((a, i) => [0.4 + i * 0.36, T => T.fx.warn(mgLane(T.x, T.y, T.dir + a, 620, 48), 1.0, 'pages')]),
    ...mgLaneAng.map((a, i) => [1.4 + i * 0.36, T => {
      const h = T.hand('L'), c = Math.cos(T.dir + a), n = Math.sin(T.dir + a);
      for (let j = 0; j < 12; j++) { const d = rand(60, 620), w = rand(-18, 18); T.fx.page(h.x, h.y, h.u, T.x + c * d - n * w, T.y + n * d + c * w, rand(10, 40), 0.25 + d / 1800, j * 0.015); }
      for (let j = 0; j < 3; j++) { const e = { x: T.x + c * (620 - j * 40), y: T.y + n * (620 - j * 40) }; T.fx.spear(h.x, h.y, h.u, e.x + rand(-14, 14), e.y + rand(-14, 14), 6, 0.32, { delay: j * 0.06, s: 0.9, stick: j === 0 }); }
      T.fx.frost(T.x + c * 300, T.y + n * 300, 60, { grow: 0.3, hold: 1 });
    }]),
  ],
});

Object.assign(MG_ACTS.stone1, {
  line: 'Raises the staff; the stone leaves its roots, arcs high across the hall, and falls where you stand in a crater of ice, then flies home.', dur: 3.8,
  ev: [
    [0.25, T => { const p = T.at = T.tgt(380); T.fx.warn(mgCircle(p, 110), 1.72, 'stone'); T.fx.warn(mgBand(p, 110, 190), 2.2, 'stoneRing'); mgGather(T, 16, 50); }],
    [0.75, T => { const s = T.stoneAt(), p = T.at; T.noStone = true; T.fx.stone(s.x, s.y, s.u, p.x, p.y, 160, 1.22, { back: 0.8, r: 14 }); T.fx.mote(s, 14, { k: 0.8 }); T.fx.frost(p.x, p.y, 120, { grow: 1.2, hold: 2 }); }],
    [1.1, T => T.fx.blizzard(T.at.x, T.at.y, 100, 30, { swirl: 160, life: 0.8, spread: 0.5 })],
    [1.97, T => { const p = T.at; mgBoom(T, p, 130, { shake: 7 }); T.fx.cluster(p.x, p.y, { n: 5, h: 90, w: 20, r: 20, strain: 0.04, hold: 0.8 }); T.fx.column(p.x, p.y, 54, 160, 0.5); }],
    [2.0, T => mgSpikeRing(T, T.at, 150, 14, { delay: 0.18, strain: 0.25, h: 62, hold: 0.7 })],
    [2.79, T => { T.noStone = false; T.fx.mote(T.stoneAt(), 16, { k: 0.6 }); T.fx.nova(T.stoneAt().x, T.stoneAt().y, 2, 20, 0.3); T.fx.flash(T.stoneAt(), 160, 0.7, 0.3); }],
  ],
});

Object.assign(MG_ACTS.bind1, {
  line: 'Turns the book toward you and reaches; pages fly the length of the hall and two great hands of ice rise out of the floor round you and close: a grab.', dur: 2.8,
  ev: [
    [0.05, T => { const p = T.tgt(380), a = Math.atan2(p.y - T.y, p.x - T.x), d = Math.hypot(p.y - T.y, p.x - T.x); T.at = { x: p.x, y: p.y, a, d }; T.fx.warn(mgLane(T.x, T.y, a, d + 60, 60), 0.85, 'bindLane', { col: 'grab' }); T.fx.warn(mgCircle(p, 80), 0.95, 'bind', { col: 'grab' }); }],
    [0.3, T => { const h = T.hand('L'); for (let i = 0; i < 14; i++) T.fx.page(h.x + rand(-14, 14), h.y + rand(-14, 14), h.u - 20, h.x + rand(-24, 24), h.y + rand(-24, 24), h.u + rand(-6, 14), 0.5, i * 0.03); T.fx.frost(T.at.x, T.at.y, 90, { grow: 0.6, hold: 1.6 }); }],
    [0.32, T => { mgGrabHand(T, T.at, -1, 0.0, 0.95, 2.4); mgGrabHand(T, T.at, 1, 0.05, 0.95, 2.4); T.fx.mist(T.at, 60, 6, 1.6); }],
    [0.6, T => { const h = T.hand('L'), A = T.at; for (let i = 0; i < 26; i++) { const d = rand(60, A.d), w = rand(-24, 24), x = T.x + Math.cos(A.a) * d - Math.sin(A.a) * w, y = T.y + Math.sin(A.a) * d + Math.cos(A.a) * w; T.fx.page(h.x, h.y, h.u, x, y, rand(10, 50), 0.2 + d / 1800, i * 0.008); } }],
    [1.27, T => { const p = T.at; T.fx.nova(p.x, p.y, 70, 6, 0.35, { w: 5 }); T.fx.shatter({ ...p, u: 40 }, 12, 0.9); T.fx.flash(p, 240, 0.9, 0.4, 3); T.fx.blizzard(p.x, p.y, 50, 20, { swirl: 200, life: 0.6 }); }],
  ],
});

Object.assign(MG_ACTS.long1, {
  name: 'The Long Spell (Frozen Tundra)',
  line: 'Plants the staff and reads aloud. Frost runs out over the whole hall and a blizzard rises; only the written circle stays clear. If he finishes, ice breaks up everywhere else. Break his stagger to stop it.', dur: 6.6,
  ev: [
    [0.5, T => { const p = T.at = mgAhead(T, 280, -150); T.fx.sigil(p.x, p.y, 0, 72, 1.2, 4.8, { spin: 0.3 }); T.fx.sigil(T.x, T.y, 40, 90, 1.4, 4.8, { spin: -0.5 }); T.fx.warn(mgBand(p, 72, 1400), 4.25, 'long'); }],
    // the hall freezes out from him, slowly, and the circle stays bare
    [0.7, T => { T.fx.frost(T.x, T.y, 900, { grow: 3.8, hold: 6, ferns: 18, hole: { x: T.at.x, y: T.at.y, r: 76 } }); }],
    ...[0.9, 1.5, 2.1, 2.7, 3.3, 3.9].map((t, i) => [t, T => {
      const s = T.stoneAt(); T.fx.mote(s, 10, { k: 0.6 }); T.fx.flash(s, 180, 0.4 + i * 0.1, 0.6);
      T.fx.blizzard(T.x + 120, T.y, 700, 40 + i * 25, { wind: 160 + i * 40, life: 1.4 });
      for (let k = 0; k < 2 + i; k++) { const a = rand(TAU), d = rand(150, 600), x = T.x + Math.cos(a) * d, y = T.y + Math.sin(a) * d; if (Math.hypot(x - T.at.x, y - T.at.y) > 110) T.fx.icicle(x, y, { s: 0.6, fall: 0.6, stay: false }); }
    }]),
    [4.75, T => {
      const p = T.at; T.fx.wind = 260;
      for (let i = 0; i < 4; i++) T.fx.nova(T.x, T.y, 30 + i * 10, 520 + i * 90, 0.8 + i * 0.12, { k: 1 });
      T.fx.flash(T, 900, 1.3, 0.8, 10);
      for (let i = 0; i < 70; i++) { const a = rand(TAU), d = rand(100, 700), x = T.x + Math.cos(a) * d, y = T.y + Math.sin(a) * d; if (Math.hypot(x - p.x, y - p.y) > 90) T.fx.spike(x, y, { delay: d / 900, h: rand(50, 110), w: rand(12, 20), strain: 0.1, hold: 1.1, lean: a, tilt: rand(0.1, 0.35) }); }
      T.fx.crack(T.x, T.y, 160, 14, 3);
    }],
  ],
});

// ---- act 1, new spells with reach
Object.assign(MG_ACTS, {
  hands1: {
    form: 1, name: 'Archive Hands', line: 'Lifts both arms; two great hands of ice rise behind you across the hall. One slams down on you, palm first, then the other sweeps the floor flat.', dur: 3.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_ARMS_UP } },
      { t: 1.15, p: { ...MG1_ARMS_UP, crouch: -1.6, hL: { f: 20, s: -28, u: 44 } } },
      // drags the first hand down
      { t: 1.38, p: { ...MG1_HIGH, hL: { f: 34, s: -12, u: -6 }, crouch: 4.5, lean: 0.22, head: -0.05, hot: 1 } },
      { t: 1.9, p: { ...MG1_HIGH, hL: { f: 30, s: -32, u: 16 }, twist: -0.5, crouch: 2, hot: 0.8 } },
      // and sweeps the other across
      { t: 2.35, p: { ...MG1_HIGH, hL: { f: 30, s: 22, u: 8 }, twist: 0.45, crouch: 3, lean: 0.1, hot: 1 } },
      { t: 2.8, p: { ...MG1_HIGH, hL: { f: 26, s: 16, u: 4 }, twist: 0.3, hot: 0.4 } },
      { t: 3.4, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.05, T => { const p = T.at = T.tgt(420); T.fx.warn(mgCircle(p, 115), 1.35, 'slamHand'); mgGather(T, 14, 60); T.fx.mote(T.hand('L'), 12); }],
      [0.1, T => {
        const p = T.at;
        T.fx.hand([
          { t: 0, x: p.x - 20, y: p.y - 60, u: 120, rot: Math.PI * 0.9, curl: 0.4, spread: 0.2, s: 60, a: 0 },
          { t: 0.6, x: p.x - 10, y: p.y - 30, u: 230, rot: Math.PI * 0.96, curl: 0.1, spread: 0.9, s: 96, a: 1 },
          { t: 1.1, x: p.x, y: p.y - 20, u: 250, rot: Math.PI, curl: 0, spread: 1, s: 100, a: 1 },
          { t: 1.27, x: p.x, y: p.y, u: 30, rot: Math.PI, curl: 0.15, spread: 1, s: 104, a: 1 },
          { t: 1.9, x: p.x, y: p.y, u: 26, rot: Math.PI, curl: 0.2, spread: 0.9, s: 104, a: 1 },
          { t: 2.3, x: p.x, y: p.y, u: 60, rot: Math.PI, curl: 0.5, spread: 0.3, s: 110, a: 0 },
        ]);
        
      }],
      [1.36, T => { const p = T.at; mgBoom(T, p, 120, { shake: 8 }); mgSpikeRing(T, p, 140, 10, { delay: 0.05, strain: 0.18, h: 52, hold: 0.6 }); }],
      [1.4, T => { const p = T.at; T.fx.warn(mgLane(p.x - 300, p.y, 0, 600, 96), 0.98, 'sweepHand'); T.fx.hand([
        { t: 0, x: p.x - 340, y: p.y - 30, u: 20, rot: Math.PI / 2, curl: 0.3, spread: 0.3, s: 70, a: 0 },
        { t: 0.6, x: p.x - 320, y: p.y - 10, u: 44, rot: Math.PI / 2, curl: 0.05, spread: 0.8, s: 96, a: 1 },
        { t: 0.98, x: p.x - 10, y: p.y, u: 34, rot: Math.PI / 2 + 0.1, curl: 0.1, spread: 1, s: 100, a: 1 },
        { t: 1.25, x: p.x + 320, y: p.y, u: 40, rot: Math.PI / 2 + 0.3, curl: 0.3, spread: 0.6, s: 100, a: 1 },
        { t: 1.6, x: p.x + 380, y: p.y, u: 70, rot: Math.PI / 2 + 0.4, curl: 0.5, spread: 0.2, s: 104, a: 0 },
      ]); }],
      ...Array.from({ length: 12 }, (_, i) => [2.15 + i * 0.045, T => { const p = T.at, x = p.x - 300 + i * 54; T.fx.frost(x, p.y, 60, { grow: 0.15, hold: 1.2, ferns: 4 }); T.fx.shatter({ x, y: p.y, u: 10 }, 3, 0.8); T.fx.blizzard(x, p.y, 30, 4, { wind: 300, life: 0.6 }); }]),
      [2.38, T => T.fx.flash(T.at, 300, 0.8, 0.4, 4)],
    ],
  },
  hail1: {
    form: 1, name: 'Hailfall', line: 'Holds the staff up; a storm gathers over the far half of the hall and icicles rain down on it, then one huge icicle falls on you.', dur: 4.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_HIGH, hot: 1 } },
      { t: 2.6, p: { ...MG1_HIGH, crouch: 0.4, head: 0.3, hot: 1 } },
      { t: 3.0, p: { ...MG1_HIGH, hR: { f: 6, s: 14, u: 38 }, crouch: -2, hot: 1 } },
      { t: 3.3, p: { ...MG1_READ, crouch: 6, lean: 0.2, head: -0.1, hot: 1 } },
      { t: 3.8, p: { ...MG1_READ, crouch: 4, hot: 0.5 } },
      { t: 4.4, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.3, T => { const p = T.at = T.tgt(380); mgGather(T, 18, 60); T.fx.blizzard(p.x, p.y, 320, 90, { wind: 80, life: 2.4, spread: 1.5 }); }],
      [0.4, T => { for (let i = 0; i < 18; i++) { const a = rand(TAU), d = Math.sqrt(rand()) * 300, x = T.at.x + Math.cos(a) * d, y = T.at.y + Math.sin(a) * d, w = 0.5 + i * 0.12; T.fx.warnLater(w, mgCircle({ x, y }, 52), 0.9, 'hail'); T.fx.icicle(x, y, { delay: w + 0.2, fall: 0.7, s: rand(0.8, 1.1) }); } }],
      [2.2, T => { const p = T.tgt(380); T.at2 = p; T.fx.warn(mgCircle(p, 125), 1.35, 'hailBig'); T.fx.icicle(p.x, p.y, { delay: 0.35, fall: 1.0, s: 2.6, h0: 520 }); }],
      [3.55, T => { const p = T.at2; mgBoom(T, p, 140, { shake: 9 }); T.fx.cluster(p.x, p.y, { n: 6, h: 120, w: 24, r: 26, strain: 0.02, hold: 1 }); mgSpikeRing(T, p, 160, 12, { delay: 0.1, strain: 0.2, h: 60 }); }],
    ],
  },
  glacier1: {
    form: 1, name: 'Glacier Line', line: 'Slams the staff down; three lines of ice spikes race across the hall at you, each growing as it runs.', dur: 2.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.5, p: { ...MG1_HIGH, hot: 0.9 } },
      { t: 0.68, p: { ...MG1_READ, crouch: 7, lean: 0.24, head: -0.05, hot: 1 } },
      { t: 1.6, p: { ...MG1_READ, crouch: 5, hot: 0.8 } },
      { t: 2.8, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.05, T => { const p = T.tgt(460), a = T.ga = Math.atan2(p.y - T.y, p.x - T.x); for (const o of [-0.38, 0, 0.38]) T.fx.warn(mgLane(T.x, T.y, a + o, 600, 56), 0.7 + Math.abs(o), 'glacier'); mgGather(T, 14, 50); }],
      [0.68, T => { const s = mgAhead(T, 40); mgBoom(T, s, 70, { shake: 5 }); for (const o of [-0.38, 0, 0.38]) mgIceRun(T, T, T.ga + o, 600, { delay: Math.abs(o) * 0.9, dt: 0.028, h0: 30, h1: 105, step: 34, strain: 0.1, hold: 0.9, even: true }); }],
    ],
  },
  orb1: {
    form: 1, name: 'Winter Orb', line: 'Holds out his hand and a ball of blizzard grows in it; it drifts after you, then he closes his fist: it pulls in, then bursts into spears of ice in every direction.', dur: 4.6, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG_IDLE } },
      { t: 0.4, p: { hL: { f: 30, s: -10, u: 24 }, twist: -0.4, head: 0.1, hot: 0.6 } },
      { t: 0.9, p: { hL: { f: 40, s: -4, u: 14 }, twist: -0.5, lean: 0.12, crouch: 2, hot: 0.8 } },
      { t: 2.6, p: { hL: { f: 38, s: -6, u: 16 }, twist: -0.45, lean: 0.08, hot: 0.8 } },
      // the fist closes
      { t: 2.9, p: { hL: { f: 26, s: -10, u: 22 }, twist: -0.3, crouch: 3, lean: 0.04, hot: 1 } },
      // and opens, flung out
      { t: 3.3, p: { hL: { f: 36, s: -34, u: 30 }, twist: -0.6, crouch: 1, lean: -0.06, hot: 1 } },
      { t: 4.6, p: { ...MG_IDLE } },
    ],
    ev: [
      [0.3, T => { const h = T.hand('L'); T.orb = T.fx.orb(h.x, h.y, h.u, { r: 8, life: 3.4, go: q => (q.t < 0.6 ? { ...mgAhead(T, 70, -10), u: T.hand('L').u, r: 26 * MG_VFX, k: 6 } : { ...T.tgt(400), u: 60, k: 0.7 }) }); T.fx.mote(h, 16, { gather: true, r: 60 }); }],
      [2.85, T => { const q = T.orb; T.at = { x: q.x, y: q.y }; T.fx.warn(mgCircle(T.at, 80), 0.45, 'orbIn'); for (let i = 0; i < 8; i++) T.fx.warn(mgLane(q.x, q.y, i / 8 * TAU, 300, 40), 0.85, 'orbOut'); q.go = () => ({ x: T.at.x, y: T.at.y, u: 40, r: 10, k: 1 }); T.fx.blizzard(q.x, q.y, 140, 50, { swirl: 260, life: 0.5 }); }],
      [3.3, T => { const p = T.at; T.orb.life = 0; mgBoom(T, p, 90, { shake: 7 }); T.fx.cluster(p.x, p.y, { n: 5, h: 70, r: 16, strain: 0.02, hold: 0.6 }); }],
      [3.7, T => { const p = T.at; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, e = mgAt(p, a, 300); T.fx.spear(p.x, p.y, 40, e.x, e.y, 6, 0.24, { s: 1.4 }); } T.fx.nova(p.x, p.y, 20, 200, 0.6); T.fx.flash(p, 400, 1, 0.4, 5); }],
    ],
  },
});

// ======================================================================================== act 2: claws, blade and black ice
// the claw wears talons of black ice, and the blade is rimed: drawn on him all through act 2
{
  const P = MgBody.prototype, draw = P.draw;
  P.draw = function (g, o) {
    draw.call(this, g, o);
    if (this.form < 3 || !this.rig.J.aL || !this.rig.J.aL[4]) return;
    const J = this.rig.J, Pp = MG_ICE2, L = PixLayer.begin(g);
    // talons off the claw, along the line of the last bone
    const a = J.aL[3], b = J.aL[4], [AX, AY] = mgScr(a.x, a.y, a.u), [BX, BY] = mgScr(b.x, b.y, b.u);
    let dx = BX - AX, dy = BY - AY; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    for (const [o2, l] of [[-0.42, 30], [0, 40], [0.42, 30]]) {
      const c = Math.cos(o2), s = Math.sin(o2), ex = dx * c - dy * s, ey = dx * s + dy * c, nx = -ey, ny = ex, len = l * MG_VFX * 0.6, w = 2.4;
      const tip = [BX + ex * len, BY + ey * len], p0 = [BX + nx * w, BY + ny * w], p1 = [BX - nx * w, BY - ny * w], mid = [BX + ex * len * 0.5 + nx * 1.2 * Math.sign(o2 || 1), BY + ey * len * 0.5 + ny * 1.2];
      L.poly([[p0[0] + nx, p0[1] + ny], [tip[0] + ex * 1.5, tip[1] + ey * 1.5], [p1[0] - nx, p1[1] - ny]], mgI(Pp.ink, 0.75));
      L.poly([p0, tip, mid], mgI(Pp.ice)); L.poly([mid, tip, p1], mgI(Pp.glac));
      L.line(Math.round(mid[0]), Math.round(mid[1]), Math.round(tip[0]), Math.round(tip[1]), mgI(Pp.frost));
    }
    // black ice grown along the blade's back
    const h = J.aR[4], w = J.w;
    if (h && w) for (let i = 0; i < 7; i++) {
      const f = 0.2 + i * 0.11, x = h.x + w.x * MG3_BLADE * AU * f, y = h.y + w.y * MG3_BLADE * AU * f, u = h.u + w.u * MG3_BLADE * AU * f, [X, Y] = mgScr(x, y, u), l = 3 + hash2(i, 4) * 4;
      L.poly([[X - 1.5, Y], [X + 1.5, Y], [X + (hash2(i, 8) - 0.5) * 3, Y - l]], mgI(Pp.ice)); L.dot(Math.round(X), Math.round(Y - l + 1), mgI(Pp.frost));
    }
    L.end();
  };
}
const mgBlade = T => { const h = T.hand3('R'), w = T.rig.J.w; return { x: h.x + w.x * MG3_BLADE * AU, y: h.y + w.y * MG3_BLADE * AU, u: Math.max(4, h.u + w.u * MG3_BLADE * AU) }; };
// an act 2 claw rake with talons: three streaks, black ice along the floor under it
function mgClawRake(T, from, to, r, u = 20, o = {}) {
  for (let i = 0; i < 3; i++) T.fx.slash(T.x, T.y, u, T.dir + from, T.dir + to, r - i * 14, { sweep: 0.09, w: i ? 9 : 16, life: 0.4 });
  for (let i = 0; i < 5; i++) { const a = T.dir + lerp(from, to, (i + 0.5) / 5); T.fx.frost(T.x + Math.cos(a) * r * 0.75, T.y + Math.sin(a) * r * 0.75, r * 0.25, { grow: 0.15, hold: 1.2, ferns: 3 }); }
  T.fx.shatter({ ...T.hand3('L') }, 8, 0.9); T.fx.flash(mgAhead(T, r * 0.6), r * 2, 0.6, 0.3);
}
Object.assign(MG_ACTS.unfold2, {
  line: 'Folds the clawed arm tight, then unfolds it across half the room; the black-ice talons rake the floor, and the four gouges burst into spikes after him.', dur: 2.4,
  ev: [
    [0.05, T => { T.fx.warn({ k: 'band', x: T.x, y: T.y, ang: T.dir - 0.3, span: 2.4, r0: 60, r: 290 }, 0.62, 'unfold'); T.fx.mote(T.heart(), 10, { gather: true, r: 40 }); }],
    [0.64, T => { mgClawRake(T, 0.95, -1.55, 280, 14); T.fx.warn({ k: 'band', x: T.x, y: T.y, ang: T.dir - 0.3, span: 2.4, r0: 150, r: 300 }, 0.55, 'unfoldIce'); }],
    [0.68, T => { for (let g = 0; g < 4; g++) for (let i = 0; i < 7; i++) { const a = T.dir + 0.9 - i * 0.38 + g * 0.04, r = 170 + g * 34; T.fx.spike(T.x + Math.cos(a) * r, T.y + Math.sin(a) * r, { delay: 0.1 + i * 0.04, h: rand(40, 70), w: 12, lean: a, tilt: 0.4, strain: 0.38, hold: 0.6 }); } }],
  ],
});
Object.assign(MG_ACTS.drag2, {
  line: 'Freezes a path ahead of him, drops the blade and slides the length of it, scraping; black ice bursts up along the cut behind him.', dur: 2.8,
  ev: [
    [0.02, T => { T.at = { x: T.x, y: T.y }; T.fx.warn(mgLane(T.x, T.y, T.dir, 500, 80), 0.62, 'drag'); for (let i = 0; i < 8; i++) { const p = mgAhead(T, 40 + i * 60); T.fx.frost(p.x, p.y, 60, { delay: i * 0.04, grow: 0.2, hold: 1.8, ferns: 4 }); } }],
    ...[0.62, 0.67, 0.72, 0.77, 0.82, 0.87].map(t => [t, T => { const p = mgBlade(T); p.u = 4; T.fx.spark(p, 10, 0.9); T.fx.shatter(p, 3, 0.7); T.fx.crack(p.x, p.y, 18, 3, 1.6); T.fx.flash(p, 120, 0.5, 0.2); }]),
    [0.7, T => T.fx.warn(mgLane(T.at.x, T.at.y, T.dir, 500, 60), 0.85, 'dragBurst')],
    [1.5, T => { mgIceRun(T, T.at, T.dir, 500, { dt: 0.025, h0: 50, h1: 90, step: 30, wob: 20, strain: 0.05, hold: 0.7 }); T.fx.flash(mgAt(T.at, T.dir, 250), 500, 0.9, 0.5, 5); }],
  ],
});
Object.assign(MG_ACTS.snap2, {
  line: 'His halves draw wide, then clap shut on whatever is in front of him, and teeth of black ice grow across the gap: a grab.', dur: 2.4,
  ev: [
    [0.02, T => { T.fx.warn(mgCone(T, T.dir, 1.8, 170), 0.56, 'snap', { col: 'grab' }); T.fx.mote(T.heart(), 14, { gather: true, r: 50 }); }],
    [0.58, T => { const p = mgAhead(T, 90); T.fx.nova(p.x, p.y, 100, 6, 0.3, { w: 5 }); T.fx.nova(T.x, T.y, 20, 180, 0.45); T.fx.cluster(p.x, p.y, { n: 6, h: 64, r: 30, w: 12, strain: 0.0, grow: 0.06, hold: 0.8 }); T.fx.shatter({ ...p, u: 50 }, 20, 1.2); T.fx.flash(p, 260, 1, 0.4, 5); T.fx.mote(T.heart(), 14, { k: 1.2 }); }],
  ],
});
Object.assign(MG_ACTS.volley2, {
  line: 'The crown spins faster, its shards ice over into spears and fly one at a time at where you stand, each leaving a cluster of black ice; the last comes from his heart.', dur: 3.8,
  ev: [
    [0.05, T => { T.crownFast = 4; T.fx.blizzard(T.heart().x, T.heart().y, 80, 30, { swirl: 200, life: 0.8 }); }],
    ...[0, 1, 2, 3, 4].map(i => [0.4 + i * 0.32, T => { const o = T.tgt(420), q = { x: o.x + (i - 2) * 18, y: o.y + (i % 2 ? 14 : -14) }; (T.shots = T.shots || [])[i] = q; T.fx.warn(mgCircle(q, 56), 0.75, 'shard'); }]),
    ...[0, 1, 2, 3, 4].map(i => [0.85 + i * 0.32, T => { const s = T.shard(MG3_SHARDS[i]), o = T.shots[i]; T.fx.spear(s.x, s.y, s.u, o.x, o.y, 4, 0.3, { s: 1.2, arc: 30, then: () => T.fx.cluster(o.x, o.y, { n: 3, h: 50, r: 14, w: 11, strain: 0, grow: 0.06, hold: 0.6 }) }); }]),
    [2.4, T => { const p = T.at = T.tgt(420); T.fx.warn(mgCircle(p, 100), 0.9, 'heartSpear'); T.fx.mote(T.heart(), 18, { gather: true, r: 60 }); }],
    [3.3, T => { const h = T.heart(), p = T.at; T.fx.spear(h.x, h.y, h.u, p.x, p.y, 4, 0.18, { s: 2.4 }); T.fx.after(0.18, () => { mgBoom(T, p, 100, { shake: 6 }); mgSpikeRing(T, p, 110, 9, { strain: 0.12, h: 60 }); }); }],
    [3.3, T => { T.crownFast = 0; }],
  ],
});
Object.assign(MG_ACTS.leap2, {
  line: 'Crouches on all four limbs and leaps across the room onto you, both arms first; the landing throws out a nova and two rings of black ice, the inner first.', dur: 3.0,
  ev: [
    [0.05, T => { const p = T.at = mgAhead(T, 420); T.fx.warn(mgCircle(p, 120), 1.38, 'leap'); T.fx.warn(mgBand(p, 120, 230), 1.9, 'leapRing'); T.fx.frost(T.x, T.y, 80, { grow: 0.4, hold: 1 }); }],
    [0.6, T => { T.jump = { t0: 0.6, dur: 0.82, h: 150 }; T.fx.nova(T.x, T.y, 10, 70, 0.4, { w: 5 }); T.fx.shatter({ x: T.x, y: T.y }, 10, 0.8); }],
    [1.42, T => { const p = T.at; mgBoom(T, p, 140, { shake: 9 }); mgSpikeRing(T, p, 90, 9, { strain: 0.02, h: 70, hold: 0.7 }); }],
    [1.46, T => mgSpikeRing(T, T.at, 185, 15, { delay: 0.12, strain: 0.32, h: 74, hold: 0.7 })],
  ],
});
// (the leap travels further now: his landing keys move to match; set after measuring)
Object.assign(MG_ACTS.sigil2, {
  line: 'Rakes runes into the floor with his talons: three sigils, one under you and two beside; each bursts into black ice, middles first, then their rings.', dur: 3.4,
  ev: [
    ...[0, 1, 2].map(i => [0.35 + i * 0.3, T => { const p = T.tgt(380), a = T.dir + Math.PI / 2, o = { x: p.x + Math.cos(a) * (i - 1) * 170, y: p.y + Math.sin(a) * (i - 1) * 170 }; (T.sig = T.sig || [])[i] = o; T.fx.sigil(o.x, o.y, 46, 96, 0.4, 1.9 - i * 0.3, { spin: 1.2 }); T.fx.warn(mgCircle(o, 46), 1.5 - i * 0.3, 'gIn'); T.fx.warn(mgBand(o, 46, 96), 2.05 - i * 0.3, 'gOut'); T.fx.spark({ ...T.hand3('L'), u: 3 }, 10, 0.7); T.fx.frost(o.x, o.y, 100, { grow: 0.8, hold: 1.4 }); }]),
    ...[0, 1, 2].map(i => [1.85, T => { const o = T.sig[i]; T.fx.cluster(o.x, o.y, { n: 5, h: 80, w: 16, r: 18, strain: 0.04, hold: 0.6 }); T.fx.nova(o.x, o.y, 4, 46, 0.35); T.fx.flash(o, 220, 0.9, 0.35, 3); }]),
    ...[0, 1, 2].map(i => [2.4 - 0.0, T => { const o = T.sig[i]; mgSpikeRing(T, o, 74, 9, { strain: 0.0, h: 52, tilt: 0.45, hold: 0.5 }); T.fx.nova(o.x, o.y, 46, 100, 0.45); }]),
  ],
});
Object.assign(MG_ACTS.savage2, {
  line: 'Claw, blade, claw, each blow throwing a fan of black ice ahead of it; then the halves open, the heart flares blue, and he lunges down a lane that bursts into spikes (the last can be countered).', dur: 3.6,
  ev: [
    [0.02, T => T.fx.warn(mgCone(T, T.dir, 2.2, 250), 0.5, 's1')],
    [0.5, T => { mgClawRake(T, -1.1, 1.1, 240, 20); for (let i = 0; i < 5; i++) { const a = T.dir - 0.7 + i * 0.35, p = mgAt(T, a, 230); T.fx.spike(p.x, p.y, { h: 46, lean: a, tilt: 0.4, strain: 0.05, hold: 0.4 }); } }],
    [0.5, T => T.fx.warn(mgCone(T, T.dir, 2.2, 260), 0.45, 's2')],
    [0.95, T => { T.fx.slash(T.x, T.y, 40, T.dir + 1.1, T.dir - 1.1, 250, { sweep: 0.09, w: 26 }); T.fx.shatter(mgBlade(T), 10, 1); for (let i = 0; i < 5; i++) { const a = T.dir + 0.7 - i * 0.35, p = mgAt(T, a, 240); T.fx.spike(p.x, p.y, { h: 50, lean: a, tilt: 0.4, strain: 0.05, hold: 0.4 }); } T.fx.flash(mgAhead(T, 150), 300, 0.7, 0.3); }],
    [0.95, T => T.fx.warn(mgCone(T, T.dir, 2.2, 250), 0.45, 's3')],
    [1.4, T => { mgClawRake(T, -1.1, 1.1, 240, 20); for (let i = 0; i < 5; i++) { const a = T.dir - 0.7 + i * 0.35, p = mgAt(T, a, 230); T.fx.spike(p.x, p.y, { h: 46, lean: a, tilt: 0.4, strain: 0.05, hold: 0.4 }); } }],
    [1.45, T => { T.at = { x: T.x, y: T.y }; T.fx.warn(mgLane(T.x, T.y, T.dir, 460, 90), 0.9, 's4', { col: 'blue' }); T.fx.mote(T.heart(), 20, { gather: true, r: 60, life: 0.6 }); T.fx.flash(T.heart(), 220, 0.8, 0.9); }],
    [2.35, T => { const p = mgAhead(T, 40); T.fx.nova(p.x, p.y, 6, 70, 0.35); T.fx.shatter({ ...p, u: 30 }, 14, 1.1); mgIceRun(T, T.at, T.dir, 460, { dt: 0.02, h0: 50, h1: 90, step: 32, strain: 0.02, hold: 0.6 }); T.fx.flash(p, 400, 1, 0.4, 6); }],
  ],
});
// the savage four's lunge goes further
for (const k of MG_ACTS.savage2.keys) if (k.p.f >= 200) k.p.f = 300;
// the opened heart: the beam freezes a wall across the floor, then he smashes the wall at you
MG_ACTS.heart2.dur = 5.2;
MG_ACTS.heart2.keys.splice(MG_ACTS.heart2.keys.length - 1, 1,
  { t: 3.0, p: { ...MG3_IDLE, crouch: 4, lean: 0.3, spread: 0.6, hR: { f: 20, s: 40, u: 110 }, hL: { f: 20, s: -40, u: 110 }, wp: 1.0, head: 0.2 } },
  { t: 3.45, p: { ...MG3_IDLE, crouch: -2, lean: -0.05, spread: 0.8, hR: { f: 10, s: 30, u: 140 }, hL: { f: 10, s: -30, u: 140 }, wp: 1.3, head: 0.3 } },
  // both arms down onto the floor: the wall breaks toward you
  { t: 3.62, p: { ...MG3_IDLE, crouch: 16, lean: 0.9, spread: 0.5, f: 30, hR: { f: 90, s: 24, u: 4 }, hL: { f: 90, s: -24, u: 4 }, wp: -0.6 } },
  { t: 4.3, p: { ...MG3_IDLE, crouch: 10, lean: 0.6, f: 30 } },
  { t: 5.2, p: { ...MG3_IDLE, f: 30 } });
Object.assign(MG_ACTS.heart2, {
  line: 'Throws himself open; a beam of frost from his heart sweeps the floor and freezes a wall of black ice across it. Then he smashes both arms down and the wall bursts toward you. Hit the heart while he is open and he staggers.',
  ev: [
    [0.05, T => T.fx.warn(mgCone(T, T.dir, 1.9, 480), 1.85, 'heart')],
    [0.6, T => { T.fx.mote(T.heart(), 24, { gather: true, r: 70, life: 0.8 }); T.fx.blizzard(T.heart().x, T.heart().y, 90, 40, { swirl: 260, life: 0.9 }); T.fx.flash(T.heart(), 260, 0.9, 1.2); }],
    ...Array.from({ length: 13 }, (_, i) => [1.9 + i * 0.05, T => {
      const h = T.heart(), a = T.dir - 0.9 + i * 0.15, e = { x: T.x + Math.cos(a) * 480, y: T.y + Math.sin(a) * 480 };
      if (i === 0) T.beamQ = T.fx.fbeam(h.x, h.y, h.u, e.x, e.y, { w: 8, life: 0.75 });
      else { T.beamQ.x1 = e.x; T.beamQ.y1 = e.y; T.beamQ.t = Math.min(T.beamQ.t, 0.2); }
      T.fx.shatter({ ...e, u: 6 }, 3, 0.8); T.fx.crack(e.x, e.y, 26, 4, 1.4);
      const w = mgAt(T, a, 300); T.fx.spike(w.x, w.y, { h: rand(70, 100), w: 18, strain: 0.05, hold: 1.7 - i * 0.05, lean: a, tilt: 0.1 });
      T.fx.frost(w.x, w.y, 70, { grow: 0.2, hold: 2.4, ferns: 4 });
    }]),
    [2.9, T => T.fx.warn(mgCone(T, T.dir, 1.9, 520), 0.72, 'heartWall')],
    [3.62, T => { mgBoom(T, mgAhead(T, 110), 110, { shake: 9 }); for (let i = 0; i < 13; i++) { const a = T.dir - 0.9 + i * 0.15, w = mgAt(T, a, 300), e = mgAt(T, a, 520); T.fx.spear(w.x, w.y, 40, e.x, e.y, 6, 0.24, { s: 1.3, delay: rand(0, 0.06), stick: i % 3 === 0 }); } }],
  ],
});

// ---- act 2, new moves that join a spell to a blow
Object.assign(MG_ACTS, {
  hands2: {
    form: 3, name: 'Puppet Hands', line: 'Reaches out with the claw; clawed hands of black ice rise out of the floor round you and pin you, and he slides down the hall and drives the blade into you.', dur: 3.0, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.5, p: { ...MG3_IDLE, hL: { f: 70, s: -30, u: 110 }, spread: 0.85, head: 0.2, lean: -0.05, hot: 1 } },
      { t: 0.95, p: { ...MG3_IDLE, hL: { f: 96, s: -10, u: 60 }, spread: 0.7, lean: 0.15, hot: 1 } },
      { t: 1.2, p: { ...MG3_IDLE, crouch: 12, lean: 0.8, hR: { f: 10, s: 40, u: 34 }, wy: 0.25, wp: -0.6, hL: { f: 40, s: -50, u: 30 } } },
      { t: 1.55, p: { ...MG3_IDLE, f: 175, lean: 0.85, crouch: 9, hR: { f: 110, s: 10, u: 42 }, wy: 0, wp: -0.05, hL: { f: 20, s: -60, u: 40 } } },
      { t: 2.1, p: { ...MG3_IDLE, f: 180, lean: 0.5, crouch: 6 } },
      { t: 3.0, p: { ...MG3_IDLE, f: 180 } },
    ],
    ev: [
      [0.05, T => { const p = T.at = T.tgt(420); T.fx.warn(mgCircle(p, 85), 0.95, 'pin', { col: 'grab' }); T.fx.warn(mgLane(T.x, T.y, T.dir, 470, 80), 1.55, 'pinLunge'); T.fx.frost(p.x, p.y, 110, { grow: 0.6, hold: 2.2 }); T.fx.mote(T.heart(), 16, { gather: true, r: 60 }); }],
      [0.1, T => { mgGrabHand(T, T.at, -1, 0.1, 0.95, 2.0, { s: 76 }); mgGrabHand(T, T.at, 1, 0.12, 0.98, 2.0, { s: 76 }); mgGrabHand(T, T.at, 0, 0.14, 1.0, 2.0, { s: 60, gap: 0, dy: -50 }); T.fx.mist(T.at, 70, 6, 1.6); }],
      [1.0, T => { const p = T.at; T.fx.nova(p.x, p.y, 80, 6, 0.3, { w: 5 }); T.fx.shatter({ ...p, u: 40 }, 12, 0.9); T.fx.flash(p, 220, 0.8, 0.3, 3); }],
      [1.2, T => { for (let i = 0; i < 7; i++) { const p = mgAhead(T, 40 + i * 60); T.fx.frost(p.x, p.y, 50, { delay: i * 0.03, grow: 0.15, hold: 1.4, ferns: 3 }); } }],
      ...[1.3, 1.36, 1.42, 1.48].map(t => [t, T => { const p = mgBlade(T); p.u = 4; T.fx.spark(p, 8, 0.8); T.fx.shatter(p, 3, 0.6); }]),
      [1.6, T => { const p = T.at; mgBoom(T, p, 110, { shake: 8 }); T.fx.cluster(p.x, p.y, { n: 6, h: 90, w: 18, r: 26, strain: 0.02, hold: 0.7 }); T.fx.slash(T.x, T.y, 40, T.dir - 0.25, T.dir + 0.25, 200, { w: 30, sweep: 0.06 }); }],
    ],
  },
  shatter2: {
    form: 3, name: 'Glacier Breaker', line: 'Punches the claw into the floor: a fan of black-ice spikes races out across the room. Then he tears a slab of ice out of the floor and hurls it at you.', dur: 3.4, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.45, p: { ...MG3_IDLE, hL: { f: 30, s: -30, u: 100 }, twist: 0.4, lean: 0.2, crouch: 4, spread: 0.7 } },
      { t: 0.62, p: { ...MG3_IDLE, hL: { f: 84, s: -10, u: -4 }, lean: 0.9, crouch: 16, twist: -0.2, spread: 0.5 } },
      { t: 1.2, p: { ...MG3_IDLE, hL: { f: 80, s: -10, u: -2 }, lean: 0.85, crouch: 15, twist: -0.2 } },
      // tears the slab out and lifts it
      { t: 1.6, p: { ...MG3_IDLE, hL: { f: 40, s: -30, u: 120 }, lean: 0.05, crouch: 1, head: 0.2, spread: 0.9, twist: 0.35 } },
      { t: 1.9, p: { ...MG3_IDLE, hL: { f: 30, s: -36, u: 128 }, lean: -0.05, crouch: 0, head: 0.25, spread: 0.9, twist: 0.45 } },
      // thrown
      { t: 2.08, p: { ...MG3_IDLE, hL: { f: 110, s: 10, u: 60 }, twist: -0.5, lean: 0.55, crouch: 8, spread: 0.6 } },
      { t: 2.6, p: { ...MG3_IDLE, twist: -0.3, lean: 0.3, crouch: 5 } },
      { t: 3.4, p: { ...MG3_IDLE } },
    ],
    ev: [
      [0.05, T => { T.fx.warn(mgCone(T, T.dir, 1.4, 480), 0.62, 'breaker'); T.fx.mote(T.hand3('L'), 14, { gather: true, r: 50 }); }],
      [0.62, T => { const p = T.hand3('L'); p.u = 0; mgBoom(T, p, 80, { shake: 8 }); for (const o of [-0.55, -0.28, 0, 0.28, 0.55]) mgIceRun(T, p, T.dir + o, 470, { dt: 0.022, h0: 40, h1: 96, step: 32, strain: 0.03, hold: 0.6, wob: 10 }); }],
      [1.25, T => { const p = T.at = T.tgt(420); T.fx.warn(mgCircle(p, 120), 1.0, 'slab'); const h = T.hand3('L'); T.fx.cluster(h.x, h.y, { n: 3, h: 60, r: 14, strain: 0.0, grow: 0.08, hold: 0.25 }); T.fx.shatter({ x: h.x, y: h.y }, 14, 1); T.fx.crack(h.x, h.y, 40, 7); }],
      [1.5, T => { T.slab = true; }],
      [2.08, T => { const h = T.hand3('L'), p = T.at; T.slab = false; T.fx.spear(h.x, h.y, h.u + 10, p.x, p.y, 10, 0.17, { s: 3.4, arc: 50, stick: false }); }],
      [2.25, T => { const p = T.at; mgBoom(T, p, 130, { shake: 10 }); T.fx.cluster(p.x, p.y, { n: 6, h: 110, w: 22, r: 26, strain: 0.0, hold: 0.8 }); mgSpikeRing(T, p, 150, 12, { delay: 0.1, strain: 0.18, h: 60 }); }],
    ],
  },
  skate2: {
    form: 3, name: 'Rime Skate', line: 'Freezes a curving path round you and glides along it, cutting three times as he passes; black ice bursts up along the path after him.', dur: 2.8, breathe: 0.3,
    keys: [
      { t: 0, p: { ...MG3_IDLE } },
      { t: 0.4, p: { ...MG3_IDLE, crouch: 10, lean: 0.6, hR: { f: 20, s: 50, u: 60 }, wy: 0.6, wp: 0.8, twist: 0.3 } },
      { t: 0.7, p: { ...MG3_IDLE, f: 100, s: 70, crouch: 8, lean: 0.7, hR: { f: 80, s: -30, u: 24 }, wy: -0.8, wp: -0.2, twist: -0.35 } },
      { t: 0.95, p: { ...MG3_IDLE, f: 170, s: 80, spin: -0.5, crouch: 8, lean: 0.6, hL: { f: 20, s: -40, u: 70 }, twist: 0.3 } },
      { t: 1.15, p: { ...MG3_IDLE, f: 210, s: 40, spin: -0.9, crouch: 8, lean: 0.7, hL: { f: 90, s: 40, u: 12 }, twist: -0.35 } },
      { t: 1.45, p: { ...MG3_IDLE, f: 250, s: -20, spin: -1.4, crouch: 6, lean: 0.5, hR: { f: 20, s: 40, u: 90 }, wy: 0.6, wp: 1.0, twist: -0.3 } },
      { t: 1.62, p: { ...MG3_IDLE, f: 255, s: -40, spin: -1.5, crouch: 10, lean: 0.75, hR: { f: 90, s: -40, u: 20 }, wy: -0.8, wp: -0.2, twist: 0.35 } },
      { t: 2.2, p: { ...MG3_IDLE, f: 255, s: -40, spin: -1.5, crouch: 7, lean: 0.4 } },
      { t: 2.8, p: { ...MG3_IDLE, f: 255, s: -40, spin: -1.5 } },
    ],
    ev: [
      [0.02, T => {
        const pts = T.path = [[0, 0], [100, 70], [170, 80], [210, 40], [250, -20], [255, -40]].map(([f, s]) => T.point(f, s));
        for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], g = Math.atan2(b.y - a.y, b.x - a.x); T.fx.warn(mgLane(a.x, a.y, g, Math.hypot(b.x - a.x, b.y - a.y) + 20, 90), 0.7 + i * 0.2, 'skate'); }
        pts.forEach((p, i) => T.fx.frost(p.x, p.y, 90, { delay: i * 0.05, grow: 0.25, hold: 2, ferns: 5 }));
      }],
      ...[0.7, 1.15, 1.62].map((t, i) => [t, T => { const a = T.ang; T.fx.slash(T.x, T.y, 30, a + 1.2, a - 1.2, 190, { w: 26, sweep: 0.08 }); T.fx.slash(T.x, T.y, 22, a + 1.0, a - 1.0, 160, { w: 12, sweep: 0.1 }); T.fx.shatter({ x: T.x, y: T.y, u: 30 }, 10, 1); T.fx.flash(T, 260, 0.8, 0.3, i === 2 ? 6 : 3); }]),
      ...Array.from({ length: 14 }, (_, i) => [0.5 + i * 0.08, T => { T.fx.shatter({ x: T.x, y: T.y }, 2, 0.6); T.fx.blizzard(T.x, T.y, 20, 3, { wind: -200, life: 0.5 }); }]),
      [1.75, T => { const P = T.path; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], g = Math.atan2(b.y - a.y, b.x - a.x); mgIceRun(T, a, g, Math.hypot(b.x - a.x, b.y - a.y), { delay: i * 0.08, dt: 0.025, h0: 50, h1: 70, step: 30, strain: 0.06, hold: 0.6 }); } }],
    ],
  },
});
// the slab in his claw while he lifts it
{
  const P = MgBody.prototype, draw = P.draw;
  P.draw = function (g, o) {
    draw.call(this, g, o);
    if (!this.slab) return;
    const h = this.hand3('L'), L = PixLayer.begin(g);
    mgSpearDraw(L, { x0: h.x - 30, y0: h.y, u0: h.u + 30, x1: h.x + 30, y1: h.y, u1: h.u + 34, air: 1, t: 0.5, s: 3.4, arc: 0, pal: MG_ICE2 });
    L.end();
  };
}

// ---- the viewer: a hunter stands far off (sheet.html?far=420) so every move's reach shows; the camera frames both
{
  const look = MgStage.look;
  MgStage.look = function () {
    const T = this.D;
    if (!this.far) return look.call(this);
    const a = this.dir * Math.PI / 4, x = this.mid.x + Math.cos(a) * this.far / 2, y = this.mid.y + Math.sin(a) * this.far / 2;
    return { x: scrX(x, 0), y: scrY(0, y, 60) };
  };
  const beside = MgStage.beside;
  MgStage.beside = function (on) {
    if (!this.far) return beside.call(this, on);
    this.who = true; G.player.absent = false;
    const a = this.dir * Math.PI / 4; G.player.place(this.mid.x + Math.cos(a) * this.far, this.mid.y + Math.sin(a) * this.far, a + Math.PI);
  };
}
