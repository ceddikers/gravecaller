'use strict';
// The Archmage's ice (docs/plan/18, effects pass 2, after the user asked for "WAY more magic"): frost that spreads over
// the floor, ice spikes that crack up out of it, icicles that fall, ice spears, frost beams, giant spectral mage
// hands, a blizzard orb, novas and snow, plus room light from every spell. It hangs on the same MgFx kit.
//
// Two palettes, so the acts read apart: act 1 is clean pale ice and white (a scholar's spell); act 2 is BLACK ICE,
// dark glass with cyan seams, the heart's light inside it (the opened monster's magic, mixed with claws and blade).
//
// Recipes (sprite-library/vfx): whole pixels, short ramps, a dark outline, see-through in quarter steps. Nothing pops:
// every spike strains first (cracks, chips, a tip shaking), then grows; every icicle shows its shadow first; every
// hand rises out of mist. Only light is soft: the room light and the cold mist.

const MG_ICE1 = { ink: [8, 16, 34], deep: [22, 48, 90], glac: [44, 92, 150], ice: [86, 150, 208], frost: [176, 226, 250], snow: [236, 250, 255], light: [150, 205, 255] };
const MG_ICE2 = { ink: [3, 3, 9], deep: [12, 14, 26], glac: [24, 30, 50], ice: [44, 58, 90], frost: [96, 214, 244], snow: [214, 252, 255], light: [90, 220, 255] };
const mgQ = a => Math.round(clamp(a, 0, 1) * 4) / 4;            // see-through in quarter steps
const mgI = (c, a = 1) => packRGB(c[0], c[1], c[2], Math.round(mgQ(a) * 255));
let MG_VFX = 1.6;                                                 // the size of every effect (pass 2 bumped it)

// a filled capsule from one point to another, its radius running r0 to r1 (screen art pixels)
function mgCap(L, x0, y0, x1, y1, r0, r1, col) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
  for (let i = 0; i <= n; i++) { const f = i / n, r = Math.max(0.5, lerp(r0, r1, f)); L.oval(lerp(x0, x1, f), lerp(y0, y1, f), r, r, col); }
}

{
  const P = MgFx.prototype, clear = P.clear, step = P.step, ground = P.ground, over = P.over;
  P.pal = function () { return this.T && this.T.form >= 2 ? MG_ICE2 : MG_ICE1; };
  P.clear = function () { clear.call(this); this.frosts = []; this.spikes = []; this.icicles = []; this.spears = []; this.chunks = []; this.hands = []; this.snow = []; this.orbs = []; this.novas = []; this.fbeams = []; this.mists = []; this.flashes = []; this.wind = 0; };

  // ---- what the spells ask for
  // frost over the floor: it grows out from the middle with a bright edge, holds, then melts from its rim
  P.frost = function (x, y, r, o = {}) { const q = { x, y, r, t: -(o.delay || 0), grow: o.grow || 0.45, hold: o.hold ?? 2.2, fade: o.fade || 0.8, seed: rand(1000), pal: this.pal(), ferns: o.ferns ?? 9, hole: o.hole || null }; this.frosts.push(q); return q; };
  // an ice spike: it strains (cracks, chips, the tip shaking) and then rises, holds, then shatters or sinks
  P.spike = function (x, y, o = {}) {
    const k = MG_VFX, a = o.lean != null ? o.lean : rand(TAU), m = o.tilt ?? rand(0.05, 0.3);
    const q = { x, y, t: -(o.delay || 0), h: (o.h || 60) * k, w: (o.w || 14) * k, lx: Math.cos(a) * m, ly: Math.sin(a) * m, strain: o.strain ?? 0.3, grow: o.grow || 0.11, hold: o.hold ?? 0.9, end: o.end || 'shatter', pal: this.pal(), seed: rand(1000), lit: 0 };
    this.spikes.push(q); return q;
  };
  // a cluster: one tall spike and smaller ones leaning out of it
  P.cluster = function (x, y, o = {}) {
    const n = o.n || 4, h = o.h || 70, r = (o.r || 18) * MG_VFX;
    this.spike(x, y, { ...o, h, tilt: rand(0.02, 0.12) });
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.4, 0.4), d = r * rand(0.6, 1.1); this.spike(x + Math.cos(a) * d, y + Math.sin(a) * d, { ...o, h: h * rand(0.4, 0.7), w: (o.w || 14) * rand(0.6, 0.85), lean: a, tilt: rand(0.35, 0.6), delay: (o.delay || 0) + rand(0.02, 0.08) }); }
    this.frost(x, y, r * 2.2, { delay: o.delay || 0, grow: 0.25, hold: (o.hold ?? 0.9) + 0.6, ferns: 6 });
  };
  // an icicle dropped from high above onto (x, y): its shadow comes first
  P.icicle = function (x, y, o = {}) { const q = { x, y, t: -(o.delay || 0), fall: o.fall || 0.7, h0: o.h0 || 360, s: (o.s || 1) * MG_VFX, pal: this.pal(), hit: false, then: o.then || null, stay: o.stay ?? true }; this.icicles.push(q); return q; };
  // an ice spear thrown from one point to another
  P.spear = function (x0, y0, u0, x1, y1, u1, air, o = {}) { const q = { x0, y0, u0, x1, y1, u1, air, t: -(o.delay || 0), s: (o.s || 1) * MG_VFX, arc: o.arc || 0, pal: this.pal(), then: o.then || null, stick: o.stick ?? true }; this.spears.push(q); return q; };
  // broken ice: little faceted pieces that fly, bounce once and melt
  P.shatter = function (p, n = 14, k = 1, o = {}) {
    const pal = o.pal || this.pal();
    for (let i = 0; i < n * MG_VFX; i++) { const a = rand(TAU), v = rand(60, 260) * k; this.chunks.push({ x: p.x, y: p.y, u: (p.u || 0) + rand(0, o.hgt || 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vu: rand(80, 320) * k, t: 0, life: rand(0.7, 1.4), s: rand() < 0.3 ? 3 : rand() < 0.6 ? 2 : 1, pal }); }
  };
  // a giant spectral hand, keyed: [{t, x, y, u, rot (screen angle of the fingers, 0 = up), curl, spread, s (palm
  // width, ground units), a}]; it rises out of mist and goes back to mist
  P.hand = function (keys, o = {}) { const q = { keys, t: 0, life: keys[keys.length - 1].t, pal: this.pal(), mir: o.mirror ? -1 : 1, claw: o.claw ?? this.T.form >= 2, mist: 0, seed: rand(100) }; this.hands.push(q); return q; };
  // snow blowing across, over an area round (x, y)
  P.blizzard = function (x, y, r, n, o = {}) { for (let i = 0; i < n; i++) { const a = rand(TAU), d = Math.sqrt(rand()) * r; this.snow.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, u: rand(10, 220), vx: (o.wind || 120) + rand(-30, 30), vy: rand(-20, 20), vu: rand(-60, -20), t: -rand(o.spread || 0), life: rand(o.life || 1.5, (o.life || 1.5) * 1.6), big: rand() < 0.25, swirl: o.swirl ? { x, y, w: o.swirl } : null }); } };
  // an orb of blizzard
  P.orb = function (x, y, u, o = {}) { const q = { x, y, u, t: 0, r: (o.r || 26) * MG_VFX, life: o.life || 9, pal: this.pal(), go: o.go || null, out: 0 }; this.orbs.push(q); return q; };
  // a frost nova: a thick ring running over the floor, ice crystals standing on its front; it breaks into arcs
  P.nova = function (x, y, r0, r1, life = 0.6, o = {}) { this.novas.push({ x, y, r0: r0 * (o.k || MG_VFX), r1: r1 * (o.k || MG_VFX), t: -(o.delay || 0), life, w: (o.w || 9) * MG_VFX, pal: o.pal || this.pal(), seed: rand(100) }); };
  // a beam of frost: grows out, holds, then breaks up into pieces from the far end
  P.fbeam = function (x0, y0, u0, x1, y1, o = {}) { const q = { x0, y0, u0, x1, y1, u1: o.u1 ?? 8, t: 0, life: o.life || 0.8, w: (o.w || 7) * MG_VFX, pal: this.pal(), seed: rand(100), grow: o.grow || 0.07 }; this.fbeams.push(q); return q; };
  // cold mist: soft (it is light, not matter)
  P.mist = function (p, r = 40, n = 4, life = 1.2) { for (let i = 0; i < n; i++) this.mists.push({ x: p.x + rand(-r, r) * 0.6, y: p.y + rand(-r, r) * 0.4, u: (p.u || 0) + rand(0, 20), r: r * rand(0.7, 1.3), t: -rand(0.15), life: life * rand(0.8, 1.2), vu: rand(8, 24) }); };
  // a burst of light: the room lights up where a big spell lands (and the camera kicks, for the biggest)
  P.flash = function (p, r = 300, a = 1, life = 0.45, shake = 0) { this.flashes.push({ x: p.x, y: p.y, u: p.u || 20, r, a, t: 0, life, col: this.pal().light }); if (shake && typeof Cam !== 'undefined') Cam.shake(shake, 0.35); };

  // ---- each step
  P.step = function (dt) {
    step.call(this, dt);
    for (const L of [this.frosts, this.novas, this.mists, this.flashes]) for (const q of L) q.t += dt;
    this.frosts = this.frosts.filter(q => q.t < q.grow + q.hold + q.fade);
    this.novas = this.novas.filter(q => q.t < q.life);
    this.mists = this.mists.filter(q => q.t < q.life);
    this.flashes = this.flashes.filter(q => q.t < q.life);
    for (const s of this.spikes) {
      const t0 = s.t; s.t += dt;
      // the strain: a crack, chips kicked up, frost round its foot
      if (t0 < 0 && s.t >= 0) { this.crack(s.x, s.y, s.w * 1.4, 4, s.strain + s.grow + s.hold + 0.6); this.frost(s.x, s.y, s.w * 1.8, { grow: s.strain + 0.05, hold: s.grow + s.hold, ferns: 5 }); }
      if (s.t > 0 && s.t < s.strain && (s.ch = (s.ch || 0) + dt) > 0.07) { s.ch = 0; this.chunks.push({ x: s.x + rand(-6, 6), y: s.y + rand(-4, 4), u: 0, vx: rand(-40, 40), vy: rand(-30, 30), vu: rand(80, 160), t: 0, life: 0.5, s: 1, pal: s.pal }); }
      if (t0 < s.strain && s.t >= s.strain) { this.shatter({ x: s.x, y: s.y }, 4, 0.7, { pal: s.pal }); this.mist({ x: s.x, y: s.y }, s.w * 1.5, 2, 0.9); }
      const end = s.strain + s.grow + s.hold;
      if (s.end === 'shatter' && t0 < end && s.t >= end) { this.shatter({ x: s.x, y: s.y, u: s.h * 0.4 }, 7 + s.h / 12, 1, { pal: s.pal, hgt: s.h * 0.5 }); this.mist({ x: s.x, y: s.y, u: 10 }, s.w * 2, 2, 1); }
    }
    this.spikes = this.spikes.filter(s => s.t < s.strain + s.grow + s.hold + (s.end === 'sink' ? 0.35 : 0));
    for (const q of this.icicles) {
      q.t += dt;
      if (!q.hit && q.t >= q.fall) {
        q.hit = true; const p = { x: q.x, y: q.y };
        this.shatter({ ...p, u: 10 }, 10 * q.s, 1.1, { pal: q.pal }); this.nova(q.x, q.y, 4, 34 * q.s, 0.45, { k: 1, pal: q.pal }); this.frost(q.x, q.y, 34 * q.s, { grow: 0.2, hold: 1.2 }); this.crack(q.x, q.y, 30 * q.s, 6); this.mist(p, 26 * q.s, 3); this.flash(p, 150 * q.s, 0.7, 0.3);
        if (q.stay) this.spike(q.x, q.y, { h: 34 * q.s / MG_VFX, w: 9 * q.s / MG_VFX, strain: 0, grow: 0.01, hold: 0.7, tilt: 0.25 });
        if (q.then) q.then(q);
      }
    }
    this.icicles = this.icicles.filter(q => q.t < q.fall + 0.05);
    for (const q of this.spears) {
      const t0 = q.t; q.t += dt;
      if (q.t > 0 && q.t < q.air && (q.tr = (q.tr || 0) + dt) > 0.025) { q.tr = 0; const p = mgSpearAt(q, q.t); this.motes.push({ x: p.x, y: p.y, u: p.u, to: null, vx: rand(-14, 14), vy: rand(-14, 14), vu: rand(-10, 20), t: 0, life: 0.5 }); this.snow.push({ x: p.x, y: p.y, u: p.u, vx: rand(-30, 30), vy: rand(-20, 20), vu: rand(-40, 10), t: 0, life: 0.5, big: false }); }
      if (t0 < q.air && q.t >= q.air) {
        const p = { x: q.x1, y: q.y1, u: q.u1 };
        this.shatter(p, 9 * q.s, 1, { pal: q.pal }); this.nova(q.x1, q.y1, 4, 30 * q.s, 0.4, { k: 1, pal: q.pal }); this.frost(q.x1, q.y1, 30 * q.s, { grow: 0.2, hold: 1 }); this.mist(p, 22 * q.s, 2); this.flash(p, 140 * q.s, 0.6, 0.25);
        if (q.stick) this.spike(q.x1, q.y1, { h: 30 * q.s / MG_VFX, w: 8 * q.s / MG_VFX, strain: 0, grow: 0.01, hold: 0.6, lean: Math.atan2(q.y0 - q.y1, q.x0 - q.x1), tilt: 0.7 });
        if (q.then) q.then(q);
      }
    }
    this.spears = this.spears.filter(q => q.t < q.air + 0.02);
    for (const c of this.chunks) {
      c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.u += c.vu * dt; c.vu -= 900 * dt;
      if (c.u < 0) { c.u = 0; if (!c.down) { c.down = true; c.vu = -c.vu * 0.3; c.vx *= 0.4; c.vy *= 0.4; } else { c.vu = 0; c.vx *= 1 - dt * 8; c.vy *= 1 - dt * 8; } }
    }
    this.chunks = this.chunks.filter(c => c.t < c.life);
    for (const h of this.hands) {
      h.t += dt;
      // mist trailing off the wrist
      if ((h.mist += dt) > 0.05 && h.t < h.life) { h.mist = 0; const k = mgHandAt(h); if (k.a > 0.2) this.motes.push({ x: k.x + rand(-10, 10), y: k.y + rand(-6, 6), u: k.u - k.s * 0.6 + rand(-10, 10), to: null, vx: rand(-20, 20), vy: rand(-10, 10), vu: rand(-30, 10), t: 0, life: rand(0.4, 0.8) }); }
    }
    this.hands = this.hands.filter(h => h.t < h.life);
    for (const s of this.snow) {
      s.t += dt; if (s.t < 0) continue;
      if (s.swirl) { const dx = s.x - s.swirl.x, dy = s.y - s.swirl.y, d = Math.hypot(dx, dy) || 1; s.vx = -dy / d * s.swirl.w - dx / d * 30; s.vy = dx / d * s.swirl.w - dy / d * 30; }
      s.x += (s.vx + this.wind) * dt; s.y += s.vy * dt; s.u = Math.max(0, s.u + s.vu * dt);
    }
    this.snow = this.snow.filter(s => s.t < s.life);
    for (const q of this.orbs) {
      q.t += dt;
      if (q.go) { const g = q.go(q); q.x += (g.x - q.x) * Math.min(1, dt * (g.k || 1.2)); q.y += (g.y - q.y) * Math.min(1, dt * (g.k || 1.2)); if (g.u != null) q.u += (g.u - q.u) * Math.min(1, dt * 3); if (g.r != null) q.r += (g.r - q.r) * Math.min(1, dt * 6); }
      // it pulls snow round itself
      if ((q.sn = (q.sn || 0) + dt) > 0.03) { q.sn = 0; const a = rand(TAU), d = q.r * rand(1.4, 2.6); this.snow.push({ x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d, u: q.u + rand(-q.r, q.r), vx: 0, vy: 0, vu: 0, t: 0, life: 0.6, big: rand() < 0.3, swirl: { x: q.x, y: q.y, w: 160 } }); }
    }
    this.orbs = this.orbs.filter(q => q.t < q.life);
    for (const q of this.fbeams) q.t += dt;
    this.fbeams = this.fbeams.filter(q => q.t < q.life);
  };

  // the room's light from every live spell
  P.shine = function (add) {
    const pal = this.pal();
    for (const q of this.flashes) { const k = q.t / q.life; add(q.x, q.y, q.u, q.r * (0.8 + k * 0.4), q.col, q.a * (1 - smooth(k)) * 1.6); }
    for (const h of this.hands) { const k = mgHandAt(h); add(k.x, k.y, k.u, 200 * k.s / 60, h.pal.light, k.a * 0.4); }
    for (const q of this.orbs) add(q.x, q.y, q.u, q.r * 8, q.pal.light, 0.55);
    for (const q of this.fbeams) { const a = 1 - smooth(q.t / q.life); for (let i = 0; i <= 4; i++) add(lerp(q.x0, q.x1, i / 4), lerp(q.y0, q.y1, i / 4), 20, 200, q.pal.light, a * 0.6); }
    for (const q of this.novas) if (q.t > 0) add(q.x, q.y, 10, lerp(q.r0, q.r1, q.t / q.life) * 1.4, q.pal.light, (1 - q.t / q.life) * 0.5);
    let n = 0; for (const s of this.spikes) if (s.t > s.strain && n++ < 14) add(s.x, s.y, s.h * 0.5, 90 + s.h, s.pal.light, 0.35);
    for (const q of this.cols) add(q.x, q.y, 40, q.r * 4, pal.light, (1 - q.t / q.life) * 0.7);
    for (const q of this.beams) add((q.x0 + q.x1) / 2, (q.y0 + q.y1) / 2, 20, 260, pal.light, (1 - q.t / q.life) * 0.7);
  };

  P.ground = function (g) {
    const L = PixLayer.begin(g);
    for (const q of this.frosts) mgFrostDraw(L, q);
    L.end();
    ground.call(this, g);
    const L2 = PixLayer.begin(g);
    for (const q of this.novas) if (q.t > 0) mgNovaDraw(L2, q);
    // shadows of what is overhead: icicles falling, hands, the orb
    for (const q of this.icicles) if (q.t > -0.3) { const k = clamp((q.t + 0.3) / (q.fall + 0.3), 0, 1), [X, Y] = mgScr(q.x, q.y), R = 16 * q.s * ART_S * (0.4 + k * 0.7); L2.oval(X, Y, R, R * TILT, mgI(MG_ICE1.ink, 0.25 + k * 0.5)); }
    for (const h of this.hands) { const k = mgHandAt(h), [X, Y] = mgScr(k.x, k.y), R = k.s * ART_S * clamp(1.2 - k.u / 300, 0.3, 1.1); if (k.a > 0.2) L2.oval(X, Y, R, R * TILT * 0.8, mgI(MG_ICE1.ink, k.a * 0.5)); }
    for (const q of this.orbs) { const [X, Y] = mgScr(q.x, q.y), R = q.r * ART_S * 1.1; L2.oval(X, Y, R, R * TILT, mgI(MG_ICE1.ink, 0.5)); }
    // spikes standing behind him are drawn under his body
    const T = this.T;
    for (const s of this.spikes) if (T && s.y < T.y - 8) mgSpikeDraw(L2, s);
    L2.end();
  };
  P.over = function (g) {
    const T = this.T, L = PixLayer.begin(g);
    for (const s of this.spikes) if (!T || s.y >= T.y - 8) mgSpikeDraw(L, s);
    for (const q of this.fbeams) mgFrostBeamDraw(L, q);
    for (const q of this.icicles) if (q.t > 0) mgIcicleDraw(L, q);
    for (const q of this.spears) if (q.t > 0) mgSpearDraw(L, q);
    for (const q of this.orbs) mgOrbDraw(L, q);
    for (const h of this.hands) mgHandDraw(L, h);
    for (const c of this.chunks) mgChunkDraw(L, c);
    for (const s of this.snow) if (s.t >= 0) { const [X, Y] = mgScr(s.x, s.y, s.u), a = Math.min(1, (s.life - s.t) * 3) * Math.min(1, s.t * 6); L.dot(X, Y, mgI(MG_ICE1.snow, a)); if (s.big) { L.dot(X - 1, Y, mgI(MG_ICE1.frost, a * 0.75)); L.dot(X + 1, Y, mgI(MG_ICE1.frost, a * 0.75)); L.dot(X, Y - 1, mgI(MG_ICE1.frost, a * 0.75)); L.dot(X, Y + 1, mgI(MG_ICE1.frost, a * 0.75)); } }
    L.end();
    over.call(this, g);
    // cold mist and the soft halo of bright things: light, so it stays soft
    g.save(); g.globalCompositeOperation = 'lighter';
    const pc = this.pal() === MG_ICE2 ? '#2aa6c8' : '#6c9cd8';
    for (const m of this.mists) if (m.t > 0) { const k = m.t / m.life; glow(g, scrX(m.x, m.y), scrY(m.x, m.y, m.u + m.vu * m.t), m.r * (0.7 + k * 0.6), pc, 0.08 * Math.sin(Math.PI * k)); }
    for (const q of this.orbs) glow(g, scrX(q.x, q.y), scrY(q.x, q.y, q.u), q.r * 2.2, pc, 0.16);
    for (const q of this.flashes) { const k = q.t / q.life; glow(g, scrX(q.x, q.y), scrY(q.x, q.y, q.u), q.r * 0.4 * (0.6 + k * 0.5), pc, q.a * 0.28 * (1 - k)); }
    for (const q of this.fbeams) { const a = 1 - smooth(q.t / q.life); for (let i = 0; i <= 6; i++) { const f = i / 6; glow(g, scrX(lerp(q.x0, q.x1, f), lerp(q.y0, q.y1, f)), scrY(lerp(q.x0, q.x1, f), lerp(q.y0, q.y1, f), lerp(q.u0, q.u1, f)), q.w * 4, pc, 0.3 * a); } }
    g.restore();
  };
}

// ---- the room light, from the effects too (the viewer and the fight both build their light here)
{
  const build = Light.build;
  Light.build = function (room) {
    build.call(this, room);
    const L = this.list, add = (x, y, z, r, col, a) => { if (a > 0.01) L.push({ x, y, z, sx: scrX(x, y), sy: scrY(x, y, z), r, col, a, cast: false, sa: a, sr: r }); };
    for (const e of G.enemies || []) if (e.fx && e.fx.shine) e.fx.shine(add);
  };
}

// ---- drawing
// frost over the floor: crystal plates in dithered pale tones, a bright leading edge as it grows, ferns of rime
function mgFrostDraw(L, q) {
  if (q.t <= 0) return;
  const P = q.pal, [X, Y] = mgScr(q.x, q.y), R = q.r * ART_S, g = smooth(Math.min(1, q.t / q.grow)) * 1.15, melt = clamp((q.t - q.grow - q.hold) / q.fade, 0, 1), lim = 1.15 - melt * 1.3;
  const s = Math.floor(q.seed), ry = R * TILT;
  if (q.hole && q.hole.X == null) { const [hx, hy] = mgScr(q.hole.x, q.hole.y); q.hole.X = hx - X; q.hole.Y = hy - Y; q.hole.R = q.hole.r * ART_S; }
  for (let j = Math.ceil(-ry); j <= ry; j++) {
    for (let i = Math.ceil(-R); i <= R; i++) {
      const d = Math.hypot(i, j / TILT) / R; if (d > 1) continue;
      if (q.hole && Math.hypot(i - q.hole.X, (j - q.hole.Y) / TILT) < q.hole.R + hash2(i >> 1, j, 5) * 3) continue;
      const n = hash2(i >> 2, j >> 1, s), arrive = d * 0.88 + n * 0.22;
      if (arrive > g || arrive > lim) continue;
      const h = hash2(i, j, s + 1), edge = g - arrive < 0.05 && g < 1.1;
      // plates: each little cell its own tone, a dark seam where cells meet
      const cell = hash2((i + (j & 1) * 3) / 7 | 0, j / 4 | 0, s + 2), seam = ((i + 400) % 7 === 0 && h < 0.6) || ((j + 400) % 4 === 0 && h < 0.4);
      let c, a;
      if (edge) { c = P.frost; a = 0.75; }
      else if (seam) { c = P.deep; a = 0.5; }
      else if (h < 0.05) { c = P.snow; a = 0.75; }
      else { c = cell < 0.3 ? P.glac : cell < 0.85 ? P.ice : P.frost; a = (1 - d * 0.5) * 0.5 * (h < 0.5 + (1 - d) * 0.5 ? 1 : 0); }
      if (melt > 0 && lim - arrive < 0.08) a *= 0.5;
      if (a > 0.12) L.dot(X + i, Y + j, mgI(c, a));
    }
  }
  // ferns of rime, out from the middle
  const fl = Math.min(g, lim);
  for (let f = 0; f < q.ferns; f++) {
    let x = X, y = Y, ang = f / q.ferns * TAU + hash2(f, s) * 0.7;
    const len = R * (0.55 + hash2(f, 3, s) * 0.4) * clamp(fl, 0, 1);
    for (let k = 0; k < len; k++) {
      ang += (hash2(f, k, s + 5) - 0.5) * 0.25; x += Math.cos(ang); y += Math.sin(ang) * TILT;
      if (q.hole && Math.hypot(x - X - q.hole.X, (y - Y - q.hole.Y) / TILT) < q.hole.R + 3) continue;
      L.dot(Math.round(x), Math.round(y), mgI(P.snow, 0.75));
      if (k % 6 === 3 && k < len - 4) for (const sd of [-1, 1]) { const b = ang + sd * 0.8; for (let m = 1; m < 5 - k / len * 3; m++) L.dot(Math.round(x + Math.cos(b) * m), Math.round(y + Math.sin(b) * m * TILT), mgI(P.frost, 0.75)); }
    }
  }
}
// a frost nova: a thick band, its front white with crystals standing on it, its back ragged; past 40% it breaks into arcs
function mgNovaDraw(L, q) {
  const P = q.pal, k = q.t / q.life, r = lerp(q.r0, q.r1, 1 - Math.pow(1 - k, 2.2)) * ART_S, [X, Y] = mgScr(q.x, q.y), w = Math.max(2, q.w * ART_S * (1 - k * 0.5)), s = Math.floor(q.seed);
  const n = Math.ceil(r * TAU * 1.2), brk = clamp((k - 0.4) / 0.6, 0, 1);
  for (let i = 0; i < n; i++) {
    const t = i / n * TAU, seg = Math.floor(t * 9 + s);
    if (hash2(seg, s) < brk * 1.2) continue;
    const c = Math.cos(t), sn = Math.sin(t), rag = hash2(i >> 1, s, 4) * w * 0.6;
    for (let j = 0; j < w - rag; j++) {
      const rr = r - j, f = j / w, col = f < 0.18 ? P.snow : f < 0.45 ? P.frost : f < 0.75 ? P.ice : P.glac;
      L.dot(Math.round(X + c * rr), Math.round(Y + sn * rr * TILT), mgI(col, (1 - k * 0.6) * (f < 0.45 ? 1 : 0.75)));
    }
    // crystals on the front
    if (hash2(i, s, 7) < 0.12 && k < 0.7) { const h = 1 + Math.floor(hash2(i, 9, s) * 4 * (1 - k)); for (let m = 1; m <= h; m++) L.dot(Math.round(X + c * r), Math.round(Y + sn * r * TILT) - m, mgI(m === h ? P.snow : P.frost, 1 - k)); }
  }
}
// an ice spike: two faces lit from the upper left, a dark outline, a white edge, cracks inside; it shakes as it strains
function mgSpikeDraw(L, s) {
  if (s.t <= 0) return;
  const P = s.pal;
  let g;
  if (s.t < s.strain) g = 0.12 * smooth(s.t / s.strain);
  else if (s.t < s.strain + s.grow) g = lerp(0.12, 1, 1 - Math.pow(1 - (s.t - s.strain) / s.grow, 2.4));
  else if (s.end === 'sink' && s.t > s.strain + s.grow + s.hold) g = 1 - smooth((s.t - s.strain - s.grow - s.hold) / 0.35);
  else g = 1;
  const jit = s.t < s.strain ? Math.round(Math.sin(s.t * 90 + s.seed) * 1) : 0;
  const h = s.h * g, [X0, Y] = mgScr(s.x, s.y), X = X0 + jit, W = s.w * ART_S * (0.5 + g * 0.5) / 2;
  const [TX, TY] = mgScr(s.x + s.lx * h, s.y + s.ly * h, h), tx = TX + jit;
  const lb = [X - W, Y], fb = [X + W * 0.15, Y + W * 0.45], rb = [X + W, Y - W * 0.05], tp = [tx, TY];
  // the dark outline, then the two faces
  L.poly([[lb[0] - 1, lb[1]], [fb[0], fb[1] + 1], [rb[0] + 1, rb[1]], [tp[0], tp[1] - 1.5]], mgI(P.ink, 0.75));
  L.poly([lb, fb, tp], mgI(P.frost));
  L.poly([fb, rb, tp], mgI(P.glac));
  // a deeper band low on the shadowed face, and a lit band low on the lit face
  L.poly([[lerp(fb[0], tp[0], 0.0), fb[1]], rb, [lerp(rb[0], tp[0], 0.3), lerp(rb[1], tp[1], 0.3)], [lerp(fb[0], tp[0], 0.3), lerp(fb[1], tp[1], 0.3)]], mgI(P.deep));
  L.poly([lb, fb, [lerp(fb[0], tp[0], 0.2), lerp(fb[1], tp[1], 0.2)], [lerp(lb[0], tp[0], 0.2), lerp(lb[1], tp[1], 0.2)]], mgI(P.ice));
  // the edges: white up the lit side and up the ridge
  L.line(Math.round(lb[0] + 1), Math.round(lb[1] - 1), Math.round(tp[0]), Math.round(tp[1] + 1), mgI(P.snow, 0.75));
  L.line(Math.round(fb[0]), Math.round(fb[1] - 1), Math.round(tp[0]), Math.round(tp[1]), mgI(P.snow));
  // cracks inside the shadowed face (cyan seams in black ice)
  if (h > 14) for (let c = 0; c < 2; c++) { const f0 = 0.25 + hash2(c, Math.floor(s.seed)) * 0.4, x0 = lerp(lerp(fb[0], rb[0], 0.5), tp[0], f0), y0 = lerp(lerp(fb[1], rb[1], 0.5), tp[1], f0); L.line(Math.round(x0), Math.round(y0), Math.round(x0 + W * 0.4), Math.round(y0 + 3 + c * 2), mgI(P === MG_ICE2 ? P.frost : P.ice, 0.75)); }
  // a crust of ice round its foot
  L.oval(X, Y + 1, W * 1.5, W * 0.5, mgI(P.ice, 0.5));
}
function mgIcicleDraw(L, q) {
  const P = q.pal, k = clamp(q.t / q.fall, 0, 1), u = q.h0 * (1 - k * k), len = 46 * q.s, w = 7 * q.s;
  const [X, Y] = mgScr(q.x, q.y, u), H = len * ART_S, W = w * ART_S / 2;
  // a streak of cold above it as it falls fast
  if (k > 0.3) for (let j = 1; j < H * 1.4 * k; j++) L.dot(X + (j % 3 === 0 ? 1 : 0), Y - H - j, mgI(P.frost, 0.5 * (1 - j / (H * 1.4))));
  L.poly([[X - W - 1, Y - H], [X + W + 1, Y - H], [X, Y + 1.5]], mgI(P.ink, 0.75));
  L.poly([[X - W, Y - H], [X, Y - H], [X, Y]], mgI(P.frost));
  L.poly([[X, Y - H], [X + W, Y - H], [X, Y]], mgI(P.glac));
  L.line(Math.round(X - W + 1), Math.round(Y - H), X, Y, mgI(P.snow));
  L.row(Math.round(X - W), Math.round(Y - H), Math.round(W * 2) + 1, mgI(P.snow, 0.75));
}
function mgSpearAt(q, t) { const k = clamp(t / q.air, 0, 1); return { x: lerp(q.x0, q.x1, k), y: lerp(q.y0, q.y1, k), u: lerp(q.u0, q.u1, k) + Math.sin(Math.PI * k) * q.arc }; }
function mgSpearDraw(L, q) {
  const P = q.pal, p = mgSpearAt(q, q.t), b = mgSpearAt(q, q.t - 0.04), [X, Y] = mgScr(p.x, p.y, p.u), [BX, BY] = mgScr(b.x, b.y, b.u);
  let dx = X - BX, dy = Y - BY; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  const len = 34 * q.s * ART_S, w = 4 * q.s * ART_S, nx = -dy, ny = dx, tip = [X + dx * len * 0.5, Y + dy * len * 0.5], tail = [X - dx * len * 0.5, Y - dy * len * 0.5];
  const A = [X + nx * w, Y + ny * w], B = [X - nx * w, Y - ny * w];
  L.poly([[tip[0] + dx * 1.5, tip[1] + dy * 1.5], [A[0] + nx, A[1] + ny], [tail[0] - dx * 1.5, tail[1] - dy * 1.5], [B[0] - nx, B[1] - ny]], mgI(P.ink, 0.75));
  L.poly([tip, A, tail], mgI(P.frost));
  L.poly([tip, B, tail], mgI(P.glac));
  L.line(Math.round(tail[0]), Math.round(tail[1]), Math.round(tip[0]), Math.round(tip[1]), mgI(P.snow));
  // a frost tail behind it
  for (let j = 1; j < len * 1.5; j++) L.dot(Math.round(tail[0] - dx * j + (hash2(j, 3) - 0.5) * 2), Math.round(tail[1] - dy * j), mgI(j < len * 0.5 ? P.snow : P.frost, 0.75 * (1 - j / (len * 1.5))));
}
function mgOrbDraw(L, q) {
  const P = q.pal, [X, Y] = mgScr(q.x, q.y, q.u), R = q.r * ART_S;
  L.oval(X, Y, R + 1.5, R + 1.5, mgI(P.ink, 0.75));
  L.oval(X, Y, R, R, mgI(P.deep, 0.75));
  // turning bands of snow inside, and a hard bright core
  for (let b = 0; b < 4; b++) { const rr = R * (0.35 + b * 0.18), sp = (b % 2 ? -1 : 1) * (2 + b); for (let i = 0; i < rr * 5; i++) { const t = i / (rr * 5) * TAU + q.t * sp; if (hash2(i, b) < 0.45) L.dot(Math.round(X + Math.cos(t) * rr), Math.round(Y + Math.sin(t) * rr * 0.55 + Math.cos(t) * rr * 0.2 * (b - 1.5)), mgI(b > 1 ? P.frost : P.ice, 0.75)); } }
  L.oval(X - R * 0.15, Y - R * 0.15, R * 0.42, R * 0.42, mgI(P.frost));
  L.oval(X - R * 0.2, Y - R * 0.2, R * 0.22, R * 0.22, mgI(P.snow));
  // crystal spines standing out of it, turning
  for (let i = 0; i < 7; i++) { const t = i / 7 * TAU + q.t * 0.9, l = R * (1.25 + hash2(i, 5) * 0.4); L.line(Math.round(X + Math.cos(t) * R * 0.8), Math.round(Y + Math.sin(t) * R * 0.8), Math.round(X + Math.cos(t) * l), Math.round(Y + Math.sin(t) * l), mgI(P.snow, 0.75)); }
}
function mgFrostBeamDraw(L, q) {
  const P = q.pal, k = q.t / q.life, [X0, Y0] = mgScr(q.x0, q.y0, q.u0), [X1, Y1] = mgScr(q.x1, q.y1, q.u1), g = smooth(Math.min(1, q.t / q.grow));
  const dx = X1 - X0, dy = Y1 - Y0, D = Math.hypot(dx, dy) || 1, nx = -dy / D, ny = dx / D, n = Math.ceil(D * g), s = Math.floor(q.seed);
  const thin = 1 - smooth(clamp((k - 0.35) / 0.65, 0, 1)), W = q.w * ART_S;
  for (let i = 0; i < n; i++) {
    const f = i / D;
    // it breaks up from its far end once it thins
    if (k > 0.5 && hash2(i >> 3, s) < (k - 0.5) * 2.4 * (0.4 + f)) continue;
    const jag = (hash2(i >> 1, s, 3) - 0.5) * 3, hw = Math.max(1, W * thin * (0.7 + 0.3 * Math.sin(f * 40 + q.t * 30)) + jag), x = X0 + dx * f, y = Y0 + dy * f;
    for (let j = -Math.ceil(hw) - 1; j <= hw + 1; j++) {
      const a = Math.abs(j) / (hw + 1), col = a > 0.95 ? P.ink : a < 0.25 ? P.snow : a < 0.5 ? P.frost : a < 0.78 ? P.ice : P.glac;
      L.dot(Math.round(x + nx * j), Math.round(y + ny * j), mgI(col, a > 0.95 ? 0.5 : 1));
    }
  }
  // its mouth: a ring of frost where it leaves
  for (let i = 0; i < 24; i++) { const t = i / 24 * TAU, r = W * 1.6 * thin + 2; L.dot(Math.round(X0 + Math.cos(t) * r), Math.round(Y0 + Math.sin(t) * r), mgI(P.snow, 0.75 * thin)); }
}
function mgChunkDraw(L, c) {
  const P = c.pal, [X, Y] = mgScr(c.x, c.y, c.u), a = Math.min(1, (c.life - c.t) * 2.5);
  if (c.s === 1) { L.dot(X, Y, mgI(P.snow, a)); return; }
  if (c.s === 2) { L.dot(X, Y, mgI(P.snow, a)); L.dot(X + 1, Y, mgI(P.ice, a)); L.dot(X, Y + 1, mgI(P.ice, a)); L.dot(X + 1, Y + 1, mgI(P.glac, a)); return; }
  L.row(X, Y - 1, 1, mgI(P.ink, a * 0.75)); L.row(X - 1, Y, 3, mgI(P.frost, a)); L.dot(X - 1, Y, mgI(P.snow, a)); L.row(X - 1, Y + 1, 3, mgI(P.glac, a)); L.dot(X, Y + 2, mgI(P.ink, a * 0.75));
}

// ---- the spectral hand
function mgHandAt(h) {
  const K = h.keys; let i = 0; while (i < K.length - 2 && h.t >= K[i + 1].t) i++;
  const a = K[i], b = K[i + 1] || a, f = b === a ? 0 : smooth(clamp((h.t - a.t) / (b.t - a.t), 0, 1)), o = {};
  for (const n of ['x', 'y', 'u', 'rot', 'curl', 'spread', 's', 'a']) o[n] = lerp(a[n] ?? (n === 'a' ? 1 : n === 's' ? 60 : 0), b[n] ?? a[n] ?? (n === 'a' ? 1 : n === 's' ? 60 : 0), f);
  return o;
}
// drawn in four passes over the same bones (outline, body, light, rim), so it reads as one solid ghostly hand; act 2's
// hands have claws
function mgHandDraw(L, h) {
  const k = mgHandAt(h); if (k.a < 0.12) return;
  const P = h.pal, [X, Y] = mgScr(k.x, k.y, k.u), S = k.s * ART_S, m = h.mir;
  const up = [Math.sin(k.rot), -Math.cos(k.rot)], sd = [Math.cos(k.rot) * m, Math.sin(k.rot) * m];
  const at = (f, s) => [X + up[0] * f * S + sd[0] * s * S, Y + up[1] * f * S + sd[1] * s * S];
  // the bones: four fingers and a thumb, each three joints, bending in as it curls
  const bones = [];
  const fing = [[-0.36, 0.62], [-0.12, 0.74], [0.12, 0.7], [0.34, 0.56]];
  fing.forEach(([s0, len], i) => {
    let ang = (s0 * 0.9) * (1 + k.spread * 0.8) * (1 - k.curl * 0.6), p = at(0.42, s0);
    const pts = [p];
    for (let j = 0; j < 3; j++) {
      const l = len / 3 * (j === 0 ? 1.15 : j === 1 ? 1 : 0.85) * S * (1 - k.curl * 0.25 * j), b = ang + k.curl * (0.55 + j * 0.35) * (s0 < 0 ? 1 : -0.4) + k.curl * 0.1;
      const dir = [up[0] * Math.cos(b) + sd[0] * Math.sin(b), up[1] * Math.cos(b) + sd[1] * Math.sin(b)];
      // curling also folds it toward the viewer: the joints shorten
      const fold = 1 - k.curl * 0.35 * j;
      p = [p[0] + dir[0] * l * fold, p[1] + dir[1] * l * fold]; pts.push(p); ang = b;
    }
    bones.push({ pts, r: S * (0.11 - i * 0.008) });
  });
  { let ang = -1.05 - k.spread * 0.4 + k.curl * 0.9, p = at(-0.05, -0.5); const pts = [p]; for (let j = 0; j < 2; j++) { const l = 0.3 * S, dir = [up[0] * Math.cos(ang) + sd[0] * Math.sin(ang), up[1] * Math.cos(ang) + sd[1] * Math.sin(ang)]; p = [p[0] + dir[0] * l, p[1] + dir[1] * l]; pts.push(p); ang += 0.5 + k.curl * 0.4; } bones.push({ pts, r: S * 0.12 }); }
  const palm = [at(0.46, -0.48), at(0.5, -0.16), at(0.5, 0.14), at(0.44, 0.44), at(0.0, 0.46), at(-0.38, 0.34), at(-0.42, -0.3), at(-0.05, -0.56)];
  const wrist = [at(-0.4, 0), at(-1.25, 0)];
  const a = k.a, pass = (grow, col, dx = 0, dy = 0) => {
    const off = p => [p[0] + dx, p[1] + dy];
    // the forearm thins away into mist
    for (let i = 0; i < 10; i++) { const f = i / 10, p = off([lerp(wrist[0][0], wrist[1][0], f), lerp(wrist[0][1], wrist[1][1], f)]), r = S * 0.34 * (1 - f * 0.6) + grow; if (hash2(i, Math.floor(h.seed)) < 1 - f * 0.9) L.oval(p[0], p[1], r, r, mgI(col, a * (1 - f * 0.75))); }
    const cc = at(0.02, -0.02); L.poly(palm.map(p => { const vx = p[0] - cc[0], vy = p[1] - cc[1], l = Math.hypot(vx, vy) || 1, k = Math.max(0.1, 1 + grow / l); return off([cc[0] + vx * k, cc[1] + vy * k]); }), mgI(col, a));
    for (const b of bones) for (let j = 0; j < b.pts.length - 1; j++) { const p0 = off(b.pts[j]), p1 = off(b.pts[j + 1]); mgCap(L, p0[0], p0[1], p1[0], p1[1], b.r + grow - j * 0.4, b.r + grow - (j + 1) * 0.5 - (j === b.pts.length - 2 ? 0.8 : 0), mgI(col, a)); }
  };
  pass(1.5, P.ink);
  pass(0, P.frost, -0.8, -0.8);
  pass(-1, P.deep, 0.4, 0.4);
  pass(-2.2, P.glac, -0.4, -0.4);
  pass(-4.2, P.ice, -1.4, -1.4);
  // claws (act 2): hooked spikes of black ice off each fingertip
  if (h.claw) for (const b of bones) { const q = b.pts[b.pts.length - 1], p = b.pts[b.pts.length - 2], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, l = S * 0.22; L.poly([[q[0] - dy / d * 2, q[1] + dx / d * 2], [q[0] + dy / d * 2, q[1] - dx / d * 2], [q[0] + dx / d * l - dy / d * l * 0.3, q[1] + dy / d * l + dx / d * l * 0.3]], mgI(P.snow, a)); }
  // runes on the back of the hand, and the knuckles lit
  const c = at(0.05, 0), rr = S * 0.22;
  for (let i = 0; i < 18; i++) { const t = i / 18 * TAU + h.t * 0.8; if (i % 3) L.dot(Math.round(c[0] + Math.cos(t) * rr), Math.round(c[1] + Math.sin(t) * rr * 0.8), mgI(P.snow, a)); }
  L.oval(c[0], c[1], 1.2, 1.2, mgI(P.snow, a));
  for (const b of bones) { const q = b.pts[1]; L.dot(Math.round(q[0] - 1), Math.round(q[1] - 1), mgI(P.snow, a * 0.75)); }
}
