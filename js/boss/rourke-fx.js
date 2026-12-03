'use strict';
// What Rourke's moves leave in the world: his rounds, muzzle flashes, gun smoke, warnings on the floor, the bombs,
// the giant cannons and their beams, the kicked cannon spinning on the floor, the fused gun's blast, and the wisps of
// his phase 2 aura. Everything is pixel art in his colours: brass for what hurts, sepia greys for smoke.
//
// What hurts is exactly what was warned. A warning can carry a blow, which lands on its shape the moment it fills.
// A round fired down a warned lane hits only inside that lane, and a beam only inside its own. Rounds with no lane
// (the roundabout's spray, the kicked cannon's) are small, and hit what they touch. Nothing here hurts unless the
// body belongs to a real fight (T.boss): in the viewer (tools/rourke) it only shows.

const RK_WARN = '255,192,96';
const RK_BRASS = ['#3a2008', '#a8661c', '#f0b448', '#ffe9a8', '#ffffff'];
const RK_SMOKE = ['#2a2622', '#423c36', '#5e564e', '#7c7266'];
const RK_HEX = ['#1a0636', '#5a1aa0', '#a050ff', '#e0c0ff', '#ffffff'];   // his dark energy, for what it does
const RK_ROUND = 24;
const RK_FAST = 1.5;   // how much faster than first set every round flies   // how wide a loose round is (a lane's round is as wide as its lane)

// copies of a body's last drawn sprite, washed with a colour (High Noon's afterimages and echoes); canvases reused
const RK_SNAPS = [];
function rkSnap(T, col, a) {
  const st = T.rig.spr, J = T.rig.J;
  if (!st || !st.w || !st.c || !J) return null;
  const c = RK_SNAPS.pop() || document.createElement('canvas');
  if (c.width < st.w || c.height < st.h) { c.width = Math.max(c.width, st.w); c.height = Math.max(c.height, st.h); }
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height);
  g.drawImage(st.c, 0, 0, st.w, st.h, 0, 0, st.w, st.h);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, st.w, st.h);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  return { c, w: st.w, h: st.h, ox: st.ox, oy: st.oy, x: scrX(J.root.x, J.root.y), y: scrY(J.root.x, J.root.y, J.root.u) };
}
const rkFree = s => { if (s && RK_SNAPS.length < 48) RK_SNAPS.push(s.c); };
const RK_ETCH = ['#3a1470', '#a868ff', '#f4e4ff'].map(PK);
const SH_POOL = ['#050208', '#1e0c2e', '#5a2a8c'].map(PK);
class RkFx {
  constructor(T) { this.T = T; this.clear(); }
  clear() { this.bullets = []; this.flashes = []; this.puffs = []; this.marks = []; this.bombs = []; this.beams = []; this.spinners = []; this.giants = []; this.rocks = []; this.wisps = []; this.wispAcc = 0; this.wispN = 0; this.scorch = []; this.sparks = []; this.later = []; this.sigils = []; this.pillars = []; this.hangs = []; this.orbs = []; this.track = null; this.rains = []; this.pools = []; if (this.echoes) for (const e of [...this.echoes, ...this.trails]) rkFree(e.spr); this.echoes = []; this.trails = []; this.etches = []; }
  // (everything still to come that can hurt: the move isn't over while any of it is)
  get busy() { return this.marks.some(k => k.blow) || this.later.length > 0 || this.bombs.length > 0 || this.beams.some(b => b.blow) || this.giants.some(g => !g.fired) || this.spinners.some(s => s.kicked && !s.taken && s.t < s.life) || this.bullets.some(b => b.path && b.blow) || this.hangs.length > 0 || this.orbs.length > 0 || !!this.track || this.echoes.some(e => !e.fired); }
  // Stops everything that could still hurt (a staged moment, or the fight's end). The smoke stays.
  disarm() { this.marks = []; this.later = []; this.bullets = []; this.beams = []; this.rains = []; for (const b of this.bombs) this.boom(b.x, b.y, b.r * 0.6, true, b.kind); this.bombs = []; for (const g of this.giants) g.fired = true; for (const s of this.spinners) if (s.kicked) s.life = Math.min(s.life, s.t); this.sigils = []; this.hangs = []; this.orbs = []; this.track = null; for (const e of this.echoes) rkFree(e.spr); this.echoes = []; this.etches = []; }
  // (true if it hurt anyone)
  hurt(blow, shapes, got, from) { const b = this.T.boss; return !!(b && blow && b.strike(blow, shapes, got, from)); }

  // ---- what the moves ask for

  // a warning on the floor, exactly the shape that will be hit, for dur seconds. blow: what lands on it when it fills
  warn(s, dur, blow) { this.marks.push({ s, t: 0, dur, blow }); }
  warnLater(wait, s, dur, blow) { this.later.push({ wait, s, dur, blow }); }
  // a round from a muzzle point m ({x, y, u}) at angle a along the floor. lane: the warned lane it runs down (it
  // starts on the lane's line, level with the muzzle, so it can't hit outside it). blow: what it does (a 'shot')
  shoot(m, a, o = {}) {
    // (every round flies half again as fast as it's asked to, and lives that much shorter, so it reaches as far: the
    // user wanted them quicker. exact: a round timed to land somewhere at the end of its life, left as asked)
    const F = o.exact ? 1 : RK_FAST, sp = (o.speed || 760) * F, L = o.lane;
    if (o.life) o = { ...o, life: o.life / F };
    let x = m.x, y = m.y, from = 0, w = RK_ROUND;
    // down a lane, it leaves the muzzle itself: as far along as the muzzle is, and as far to the side (up to where it
    // would leave the lane). It hits a strip that narrow, round its own line, so it can't hit outside the lane
    if (L) {
      a = L.ang; const c = Math.cos(a), n = Math.sin(a), along = (m.x - L.x) * c + (m.y - L.y) * n, room = Math.max(0, L.w / 2 - 12), side = clamp(-(m.x - L.x) * n + (m.y - L.y) * c, -room, room);
      from = Math.max(0, along); x = L.x + c * from - n * side; y = L.y + n * from + c * side; w = L.w - 2 * Math.abs(side);
    }
    this.bullets.push({ x, y, u: o.floor ? m.u : Math.max(20, m.u), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vu: o.floor ? -Math.max(20, m.u) / (o.life || 1.4) : 0, a, t: 0, life: o.life || 1.4, big: o.big || 0, w, end: L ? L.len : 1e9, gone: from, blow: o.blow === undefined ? 'shot' : o.blow, got: new Set(), col: o.col, path: o.path || null, sp });
    this.flash(m, a, o.big ? 1.6 : 1, o.col);
    if (this.T.boss && !o.quiet) Sfx.play(o.loud ? 'rkBlast' : 'rkShot', o.loud ? 1 : 0);
  }
  // A muzzle flash at m. When m knows which way the barrel points (m.d, from rkMuzzle), it's a real one: a jet of fire
  // straight out of the mouth that blooms into a ball and is gone in three frames, a spit of fire out of each side of
  // the gap between the drum and the barrel, a few burning grains of powder flung ahead, and a jet of smoke that
  // shoots out, stops dead in the air and hangs there. Without a barrel (a round hung in the air, a ricochet) it's
  // only the bloom, along the floor at angle a.
  flash(m, a, k = 1, col) {
    const d = m.d && Math.hypot(m.d.x, m.d.y, m.d.u) > 0.5 ? m.d : { x: Math.cos(a), y: Math.sin(a), u: 0 };
    this.flashes.push({ x: m.x, y: m.y, u: m.u, a, d, gun: !!m.d, m: m.d ? { x: m.x, y: m.y, u: m.u, d: m.d } : null, t: 0, k, col, seed: rand(99) });
    const hex = col === 'hex';
    for (let i = 0; i < 3 + k * 3; i++) {
      const sp = rand(110, 330) * (0.7 + k * 0.3), jit = () => rand(-0.22, 0.22);
      this.puff(m.x + d.x * 6, m.y + d.y * 6, m.u + d.u * 6, (d.x + jit()) * sp, (d.y + jit()) * sp, (d.u + jit()) * sp + rand(4, 16), 2.5 + k * 1.6 + rand(0, 2), 0.7 + k * 0.2);
      const p = this.puffs[this.puffs.length - 1]; p.dr = 9; if (hex) p.hex = true;
    }
    if (m.d) {
      // (the gap between drum and barrel spits a little smoke out to each side)
      const g = rkGap(m), sx = -d.y, sy = d.x, l = Math.hypot(sx, sy) || 1;
      for (const sd of [-1, 1]) { this.puff(g.x, g.y, g.u, sx / l * sd * rand(60, 110), sy / l * sd * rand(60, 110), rand(10, 24), 1.6 + k * 0.6, 0.45); const p = this.puffs[this.puffs.length - 1]; p.dr = 10; if (hex) p.hex = true; }
      if (!hex) for (let i = 0; i < 2 + k * 2; i++) { const sp = rand(260, 520); this.sparks.push({ x: m.x, y: m.y, u: m.u, vx: (d.x + rand(-0.18, 0.18)) * sp, vy: (d.y + rand(-0.18, 0.18)) * sp, vu: d.u * sp + rand(20, 90), t: 0, life: rand(0.08, 0.18) }); }
    }
    Cam.shake(1.5 * k, 0.08);
  }
  puff(x, y, u, vx, vy, vu, r = 5, life = 0.7) { this.puffs.push({ x, y, u, vx, vy, vu, r, t: 0, life: life * rand(0.8, 1.25), seed: rand(99) }); }
  // a bomb, thrown from p to land at q after `air` seconds; it goes off `fuse` seconds after landing. Its warning
  // is on the floor from the start, and fills as it goes off
  bomb(p, q, air, fuse, r = 120) {
    const vu = (q.u || 0) - p.u + 0.5 * 900 * air * air;
    this.bombs.push({ x: p.x, y: p.y, u: p.u, vx: (q.x - p.x) / air, vy: (q.y - p.y) / air, vu: vu / air, t: 0, land: air, fuse, r, spin: rand(TAU), down: false });
    this.warn({ k: 'circle', x: q.x, y: q.y, r }, air + fuse);
  }
  // A spent casing shaken out of a drum (Spent Brass): thrown from p, it tumbles through the air, lands at q after
  // `air` seconds, rattles, and pops `fuse` seconds later in a small burst. Its circle is warned from the start
  casing(p, q, air, fuse, r = 64) {
    this.bomb(p, q, air, fuse, r);
    Object.assign(this.bombs[this.bombs.length - 1], { kind: 'casing', spin: rand(TAU), w: rand(-18, 18) });
  }
  // A round coming down out of the sky onto (x, y) (High Noon's iron rain): its circle is warned for dur seconds, and
  // the round falls in over the last of them, landing as it fills
  // a pool of shadow sliding along the floor from a to b (High Noon: his shadow pulling loose, and going home), dur
  // seconds on the way, then lying there stay seconds and fading
  // High Noon, a ghost gliding: a copy of him as he is now, fading where he was
  afterimage(T) { const spr = rkSnap(T, '#5a24b4', 0.62); if (spr) this.trails.push({ spr, t: 0, life: 0.32 }); }
  // and an echo of him: a copy left frozen mid-draw, which fires down its warned lane L from muzzle m after wait
  // (wait null: it hangs there until a round reaches it: relay)
  echo(T, m, L, wait) { const e = { spr: rkSnap(T, '#9a64ff', 0.3), m, L, t: 0, fire: wait === null ? 1e9 : wait, fired: false, seed: rand(99), flash: 0 }; this.echoes.push(e); return e; }
  // A held echo fires now, down L: a round passed on to it, passed on again. Its line is burned into the street
  relay(e, L, to) {
    this.shoot(e.m, L.ang, { lane: L, speed: 1300, col: 'hex', big: 1 });
    e.flash = 0.18; e.L = L;
    this.etches.push({ x0: e.m.x, y0: e.m.y, x1: to.x, y1: to.y, t: 0, burn: -1 });
    for (let i = 0; i < 6; i++) this.wispAt(e.m.x, e.m.y, 14);
  }
  // every held echo comes apart at once, and the lines between them flare and fade
  shatter() {
    for (const e of this.echoes) if (e.fire > 1e8) { e.fired = true; e.fire = e.t; FX.ring(e.m.x, e.m.y, 6, 70, '#d8b8ff', 0.3, 3); }
    for (const q of this.etches) q.burn = 0;
  }
  pool(a, b, dur, stay) { this.pools.push({ x0: a.x, y0: a.y, x1: b.x, y1: b.y, t: 0, dur, stay }); }
  rain(x, y, r, dur) { this.warn({ k: 'circle', x, y, r }, dur, 'rain'); this.rains.push({ x, y, r, t: 0, dur, seed: rand(99) }); }
  // the cannon he drops from his hand at h (world point), pointing along a: it falls until he kicks it
  drop(h, a) { const s = { x: h.x, y: h.y, u: h.u, vx: 0, vy: 0, vu: 40, a, w: 0, t: 0, rate: 0.1, next: 1e9, life: 1e9, fire: 1e9, kicked: false }; this.spinners.push(s); return s; }
  // a cannon slipping out of a hand that has given up on it (his end). It leaves the hand as it was held: pointing
  // the way the barrel pointed, tipped down as far (p), moving as the hand moved. It falls muzzle first, the muzzle
  // strikes the floor, it tips over flat with a clank, bounces once, slides a little and lies still.
  let(h, d, v = { x: 0, y: 0, u: 0 }) {
    const s = this.drop(h, Math.atan2(d.y, d.x));
    Object.assign(s, { slip: true, p: Math.max(0, -Math.asin(clamp(d.u, -1, 1))), vx: v.x, vy: v.y, vu: Math.min(0, v.u), w: rand(-1.2, 1.2), keep: true, hits: 0 });
    return s;
  }
  // kick it: it shoots off along the floor, hopping and spinning wildly, firing as it turns
  kick(s, vx, vy, o = {}) { Object.assign(s, { vx, vy, vu: 220, w: 22, kicked: true, fire: s.t + 0.12, next: s.t + 0.12, life: s.t + (o.life || 2.5) }); }
  // a giant copy of his cannon, floating at (x, y) and pointing along a; it fades in, fires one beam at `fire`
  // seconds (len long, w wide) and fades away. Its lane is warned from 0.35 seconds until it fires
  giant(x, y, a, fire, o = {}) {
    const g = { x, y, a, t: 0, fire, fired: false, recoil: 0, len: o.len || 1300, w: o.w || 104, seed: rand(99) };
    this.giants.push(g);
    const m = rkGiantMouth(g);
    g.lane = { k: 'lane', x: m.x, y: m.y, ang: a, len: g.len, w: g.w };
    this.warnLater(0.35, g.lane, fire - 0.35);
    if (this.T.boss) Sfx.play('rkGiant');
    return g;
  }
  // a blast of light: from m along a, len long and w wide, for dur seconds. shape: what it hits (its warning),
  // once each, for as long as it lasts
  beam(m, a, len, w, dur, follow = true, shape = null, blow = null, col) { this.beams.push({ x: m.x, y: m.y, u: m.u, a, len, w, t: 0, dur, follow, shape, blow, got: new Set(), col }); Cam.shake(9, dur); if (this.T.boss) Sfx.play(col ? 'rkRail' : 'rkBeam', dur); }
  // ---- his dark energy (the moves added after the user's "damn this guy's got style")

  // a round down a path of lanes, turning at each corner (Bank Shot: off the wall). Every leg is warned until it has
  // passed. path: the lanes, in order
  bank(m, path, o = {}) {
    let at = o.wait || 0;
    for (const L of path) { at += L.len / (o.speed || 1300); this.warn(L, at); }
    this.shoot(m, 0, { speed: o.speed || 1300, lane: path[0], path: path.slice(1), blow: 'hex', col: 'hex', big: 1, life: 9, loud: 1 });
  }
  // a sigil burnt into the floor where a round went in; it erupts into a pillar of dark energy when its warning fills
  sigil(x, y, r, dur) { this.warn({ k: 'circle', x, y, r }, dur, 'grave'); this.sigils.push({ x, y, r, t: 0, dur, seed: rand(99) }); }
  // a round left hanging in the air (Dead Halo), pointing out along a, until it's released down its warned lane
  hang(x, y, u, a, until) {
    const L = { k: 'lane', x, y, ang: a, len: this.T.real ? Math.max(40, pitRay(x, y, a, 6)) : 700, w: 46 };
    this.warn(L, until);
    this.hangs.push({ x, y, u, a, t: 0, until, L, seed: rand(99) });
    this.flash({ x, y, u }, a, 0.6, 'hex');
  }
  // the black orb (Eclipse): it drifts toward `to`, dragging everyone near toward it, and implodes after `life`
  orb(m, to, life = 3) {
    const a = Math.atan2(to.y - m.y, to.x - m.x), d = Math.hypot(to.x - m.x, to.y - m.y);
    this.orbs.push({ x: m.x, y: m.y, u: m.u, a, sp: Math.min(170, d / 2), t: 0, life, r: 175, seed: rand(99) });
  }
  // a crosshair lane that follows aim until it locks (Last Rites): drawn in ground(), fired by the move
  aim(L, k, locked) { this.track = { L, k, locked }; }

  // the aura erupting: chunks of the floor torn up and thrown out round him, dust, a shockwave, a hard shake
  burst() {
    const T = this.T;
    for (let i = 0; i < 18; i++) { const a = rand(TAU), r = rand(10, 40), sp = rand(60, 200); this.rocks.push({ x: T.x + Math.cos(a) * r, y: T.y + Math.sin(a) * r * 0.8, u: 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.8, vu: rand(320, 620), s: rand(2, 4.5), a: rand(TAU), w: rand(-9, 9), t: 0, down: 0 }); }
    for (let i = 0; i < 18; i++) { const a = rand(TAU); this.puff(T.x + Math.cos(a) * 26, T.y + Math.sin(a) * 18, 2, Math.cos(a) * rand(120, 220), Math.sin(a) * rand(80, 150), rand(10, 40), rand(6, 9), 0.7); }
    for (let i = 0; i < 36; i++) this.wisp({ ang: i / 36 * TAU, vr: rand(260, 420), vu: rand(40, 140), u: rand(0.05, 0.7), life: rand(0.6, 0.95) });
    FX.ring(T.x, T.y, 20, 300, '#c080ff', 0.5, 9); FX.ring(T.x, T.y, 10, 190, '#f4e6ff', 0.35, 5);
    this.scorch.push({ x: T.x, y: T.y, r: 60, t: 0, seed: rand(99) });
    Cam.shake(12, 0.5);
  }
  // one wisp of his aura. It lives in his own frame (an angle round him, a distance out, a height), so it stays
  // with him as he moves; o can set where it starts and how fast it flies out (the burst)
  wisp(o = {}) {
    const T = this.T, i = this.wispN++, H = T.rig.J.head.u;
    this.wisps.push({ ang: o.ang !== undefined ? T.rig.ang + o.ang : T.rig.ang + i * 2.39996, r: (8 + hash2(i, 61) * 7) / ART_S, u: (o.u !== undefined ? o.u : hash2(i, 62) * 0.75) * H,
      vu: o.vu || (42 + hash2(i, 63) * 40), w: (hash2(i, 64) > 0.5 ? 1 : -1) * (1.1 + hash2(i, 65) * 1.1), vr: o.vr || 0, life: o.life || (1.3 + hash2(i, 66) * 0.7), seed: hash2(i, 67) * 9, t: 0, trail: [], next: 0 });
  }
  // a bomb going off. dud: only smoke (stopped early), nothing hit
  boom(x, y, r, dud = false, kind) {
    if (kind === 'casing') return this.pop(x, y, r, dud);
    FX.ring(x, y, r * 0.3, r, '#ffc860', 0.4, 8);
    for (let i = 0; i < 16; i++) { const a = rand(TAU), k = rand(0.2, 1); this.puff(x + Math.cos(a) * r * 0.4 * k, y + Math.sin(a) * r * 0.3 * k, rand(2, 30), Math.cos(a) * rand(40, 160), Math.sin(a) * rand(30, 110), rand(20, 90), rand(7, 13), 1); }
    if (dud) return;
    for (let i = 0; i < 14; i++) { const a = rand(TAU); this.sparks.push({ x, y, u: 6, vx: Math.cos(a) * rand(100, 340), vy: Math.sin(a) * rand(80, 240), vu: rand(80, 300), t: 0, life: rand(0.3, 0.6) }); }
    this.scorch.push({ x, y, r: r * 0.7, t: 0, seed: rand(99) });
    Cam.shake(7, 0.25);
    if (this.T.boss) Sfx.play('rkBoom');
    this.hurt('bomb', [{ k: 'circle', x, y, r }], new Set(), { x, y });
  }

  // a casing popping: a sharp little burst of brass and violet, a ring, sparks, a scorch
  pop(x, y, r, dud = false) {
    FX.ring(x, y, r * 0.25, r, '#d8a0ff', 0.3, 6);
    for (let i = 0; i < 7; i++) { const a = rand(TAU); this.puff(x + Math.cos(a) * 8, y + Math.sin(a) * 6, rand(2, 14), Math.cos(a) * rand(40, 120), Math.sin(a) * rand(30, 90), rand(20, 60), rand(4, 7), 0.7); if (i % 2) this.puffs[this.puffs.length - 1].hex = true; }
    if (dud) return;
    for (let i = 0; i < 10; i++) { const a = rand(TAU); this.sparks.push({ x, y, u: 4, vx: Math.cos(a) * rand(90, 260), vy: Math.sin(a) * rand(70, 190), vu: rand(60, 240), t: 0, life: rand(0.2, 0.45) }); }
    this.scorch.push({ x, y, r: r * 0.55, t: 0, seed: rand(99) });
    Cam.shake(3, 0.12);
    if (this.T.boss) Sfx.play('rkPop');
    this.hurt('brass', [{ k: 'circle', x, y, r }], new Set(), { x, y });
  }

  // ---- each step

  // A let-go cannon coming to rest (see let). While it's tipped, its muzzle is its lowest point, so that is what
  // touches first; then it falls flat over the next fifth of a second.
  settle(s, dt) {
    const G = RK_GUN_W, low = s.u - Math.sin(s.p) * G;
    if (!s.down && low <= 2) { s.down = true; s.u = 2 + Math.sin(s.p) * G; s.vu = 0; this.clank(s, 0.6); }
    if (s.down) {
      // it tips over onto its side, pivoting on the muzzle (so the grip end comes down)
      if (s.p > 0) { const was = s.p; s.p = Math.max(0, s.p - dt * 7); s.u = Math.max(4, s.u - (Math.sin(was) - Math.sin(s.p)) * G); if (!s.p) { s.vu = 70; s.u = 4; this.clank(s, 1); } else s.vu = 0; }
      else if (s.u <= 4) {
        s.u = 4;
        if (s.vu < -40 && s.hits < 3) { s.vu = -s.vu * 0.32; s.vx *= 0.55; s.vy *= 0.55; s.w *= 0.5; this.clank(s, 0.4); } else s.vu = 0;
        const f = Math.exp(-7 * dt); s.vx *= f; s.vy *= f; s.w *= Math.exp(-6 * dt);
      }
    }
  }
  clank(s, k) {
    s.hits++;
    this.puff(s.x + Math.cos(s.a) * 20, s.y + Math.sin(s.a) * 20, 3, 0, 0, 12 * k, 3 + k * 3, 0.5);
    for (let i = 0; i < 2 + k * 4; i++) { const g = rand(TAU); this.sparks.push({ x: s.x + Math.cos(s.a) * 20, y: s.y + Math.sin(s.a) * 20, u: 4, vx: Math.cos(g) * rand(40, 140), vy: Math.sin(g) * rand(30, 100), vu: rand(40, 160), t: 0, life: rand(0.15, 0.35) }); }
    if (k > 0.8) Cam.shake(2, 0.1);
    if (this.T.boss) Sfx.play('rkClank', k > 0.8 ? 1 : 0);
  }

  step(dt) {
    for (const k of this.later) if ((k.wait -= dt) <= 0) this.warn(k.s, k.dur, k.blow);
    this.later = this.later.filter(k => k.wait > 0);
    for (const k of this.marks) { k.t += dt; if (k.t >= k.dur && k.blow) { this.hurt(k.blow, [k.s], new Set(), this.T); k.blow = null; } }
    this.marks = this.marks.filter(k => k.t < k.dur);
    for (const q of this.pools) q.t += dt;
    for (const q of this.trails) q.t += dt;
    for (const q of this.trails) if (q.t >= q.life) rkFree(q.spr);
    this.trails = this.trails.filter(q => q.t < q.life);
    for (const q of this.etches) { q.t += dt; if (q.burn >= 0) q.burn += dt; }
    this.etches = this.etches.filter(q => q.burn < 1.4);
    for (const e of this.echoes) {
      e.t += dt; e.flash = Math.max(0, e.flash - dt);
      if (!e.fired && e.t >= e.fire) {
        e.fired = true;
        this.shoot(e.m, e.L.ang, { lane: e.L, speed: 1000, big: 1, col: 'hex' }); e.flash = 0.14;
        if (e.spr) for (let i = 0; i < 4; i++) this.wispAt(e.m.x, e.m.y, 12);
      }
      // (once it's fired it comes apart into smoke)
      if (e.fired && e.t >= e.fire + 0.34) { rkFree(e.spr); e.gone = true; for (let i = 0; i < 8; i++) this.wispAt(e.m.x, e.m.y, 22); }
    }
    this.echoes = this.echoes.filter(e => !e.gone);
    this.pools = this.pools.filter(q => q.t < q.dur + q.stay + 0.4);
    for (const b of this.bullets) {
      b.t += dt;
      const was = { x: b.x, y: b.y }, step = Math.hypot(b.vx, b.vy) * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.gone += step; b.trav = (b.trav || 0) + step; if (b.vu) b.u = Math.max(0, b.u + b.vu * dt);
      if (b.big && (b.wake = (b.wake || 0) - dt) <= 0 && this.puffs.length < 340) { b.wake = 0.05; this.puff(b.x - b.vx * 0.03, b.y - b.vy * 0.03, b.u, rand(-8, 8), rand(-8, 8), 6, 2.5, 0.32); if (b.col === 'hex') this.puffs[this.puffs.length - 1].hex = true; }
      // it hits whatever it passed through since the last step: a short stretch of its own lane
      if (this.T.boss && !b.dead) {
        const s = { k: 'lane', x: was.x, y: was.y, ang: b.a, len: step + 4, w: b.w };
        if (this.hurt(b.blow, [s], b.got, was)) b.dead = true;
      }
      // (it stops at the end of its lane, or at the wall)
      if (b.gone > b.end && b.path && b.path.length) {
        // off the wall: sparks, a ping, and on down the next lane
        const L = b.path.shift();
        Object.assign(b, { x: L.x, y: L.y, a: L.ang, vx: Math.cos(L.ang) * b.sp, vy: Math.sin(L.ang) * b.sp, end: L.len, gone: 0, got: new Set() });
        for (let i = 0; i < 10; i++) { const g = rand(TAU); this.sparks.push({ x: L.x, y: L.y, u: b.u, vx: Math.cos(g) * rand(80, 260), vy: Math.sin(g) * rand(60, 200), vu: rand(40, 220), t: 0, life: rand(0.2, 0.45) }); }
        this.flash({ x: L.x, y: L.y, u: b.u }, L.ang, 1.2, 'hex'); Cam.shake(3, 0.1);
        if (this.T.boss) Sfx.play('rkRicochet');
      }
      if (b.gone > b.end || (this.T.real && Math.hypot(b.x - PIT.cx, b.y - PIT.cy) > PIT.R - 6)) { b.dead = true; this.puff(b.x, b.y, b.u, -b.vx * 0.05, -b.vy * 0.05, 10, 4, 0.4); }
    }
    this.bullets = this.bullets.filter(b => b.t < b.life && !b.dead);
    for (const f of this.flashes) f.t += dt;
    this.flashes = this.flashes.filter(f => f.t < 0.1);
    for (const p of this.puffs) { p.t += dt; const d = Math.exp(-(p.dr || 3) * dt); p.vx *= d; p.vy *= d; p.vu = p.vu * d + 10 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.u += p.vu * dt; }
    this.puffs = this.puffs.filter(p => p.t < p.life);
    if (this.puffs.length > 400) this.puffs.splice(0, this.puffs.length - 400);
    for (const s of this.sparks) { s.t += dt; s.vu -= 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.u = Math.max(0, s.u + s.vu * dt); }
    this.sparks = this.sparks.filter(s => s.t < s.life);
    for (const s of this.scorch) s.t += dt;
    this.scorch = this.scorch.filter(s => s.t < 6);
    for (const b of this.bombs) {
      b.t += dt; b.spin += dt * (b.down ? 2 : 9);
      if (!b.down) { b.vu -= 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.u += b.vu * dt; if (b.t >= b.land) { b.down = true; b.u = 0; this.puff(b.x, b.y, 2, 0, 0, 10, b.kind ? 3 : 6, 0.5); if (this.T.boss && (!b.kind || Math.random() < 0.4)) Sfx.play('rkClank', b.kind ? 0 : 1); } }
      if (!b.kind && Math.random() < 0.6) this.sparks.push({ x: b.x + rand(-3, 3), y: b.y, u: b.u + 15, vx: rand(-40, 40), vy: rand(-30, 30), vu: rand(40, 140), t: 0, life: 0.25 });
      if (b.kind === 'casing') b.spin += (b.down ? b.w * 0.15 * Math.max(0, 1 - (b.t - b.land) * 3) : b.w) * dt;
      if (b.t >= b.land + b.fuse) { b.gone = true; this.boom(b.x, b.y, b.r, false, b.kind); }
    }
    this.bombs = this.bombs.filter(b => !b.gone);
    for (const s of this.spinners) {
      s.t += dt;
      if (s.back) { const k = Math.min(1, dt * 9); s.x += (s.back.x - s.x) * k; s.y += (s.back.y - s.y) * k; }
      else { const d = Math.exp(-(s.kicked ? 2.6 : 0) * dt); s.vx *= d; s.vy *= d; s.x += s.vx * dt; s.y += s.vy * dt; }
      // (off the wall, if it gets that far)
      if (this.T.real) { const dx = s.x - PIT.cx, dy = s.y - PIT.cy, d = Math.hypot(dx, dy), m = PIT.R - 30; if (d > m) { s.x = PIT.cx + dx / d * m; s.y = PIT.cy + dy / d * m; const dot = (s.vx * dx + s.vy * dy) / d; s.vx -= 2 * dot * dx / d; s.vy -= 2 * dot * dy / d; } }
      // it falls and bounces; kicked, it keeps hopping as it spins
      s.vu -= 900 * dt; s.u += s.vu * dt;
      if (s.slip) this.settle(s, dt);
      else if (s.u < 4) { s.u = 4; s.vu = s.kicked && s.t < s.life ? rand(90, 200) : 0; if (s.kicked && s.t < s.life && this.T.boss && Math.random() < 0.5) Sfx.play('rkClank', 0); }
      s.w = s.kicked ? (s.t < s.life ? 20 + Math.sin(s.t * 5.3) * 8 + Math.sin(s.t * 13.1) * 4 : s.w * Math.exp(-3 * dt)) : s.w; s.a += s.w * dt;
      // it leaves the hand upright, as it was held, and rolls onto its side once it's on the floor (kicked, at once)
      if (s.kicked && !s.slip) s.p = chase(s.p || 0, 0, 10, dt);
      s.roll = chase(s.roll || 0, s.kicked || (s.slip ? s.down && !s.p : s.u < 8) ? 1 : 0, s.kicked ? 14 : 7, dt);
      // (it fires out of its own mouth)
      if (s.t > s.fire && s.t < s.life && s.t >= s.next) { s.next = s.t + s.rate; this.shoot(rkPropMouth(s), s.a, { speed: 560, life: 1.2, blow: 'spray' }); }
    }
    this.spinners = this.spinners.filter(s => (s.t < s.life + 0.4 || s.keep) && !s.taken);
    for (const g of this.giants) {
      g.t += dt; g.recoil = Math.max(0, g.recoil - dt * 3);
      if (!g.fired && g.t >= g.fire) { g.fired = true; g.recoil = 1; const m = rkGiantMouth(g); this.beam({ ...m, u: 40 }, g.a, g.len, g.w, 0.7, false, g.lane, 'giant'); this.flash({ ...m, u: 40 }, g.a, 2.4); }
    }
    this.giants = this.giants.filter(g => g.t < g.fire + 1.3);
    // the aura's wisps: a steady stream while it's on, each rising and curling round him, then fading
    const T = this.T, k = T.aura || 0;
    if (k > 0.02) { this.wispAcc += dt * 22 * k; while (this.wispAcc >= 1) { this.wispAcc -= 1; this.wisp(); } }
    for (const w of this.wisps) {
      w.t += dt; w.ang += w.w * dt; w.u += w.vu * dt; w.vr *= Math.exp(-5 * dt); w.r += (w.vr + 6 + Math.sin(w.t * 3 + w.seed) * 10) * dt;
      if (w.t >= w.next) { w.next = w.t + 0.035; w.trail.push({ ang: w.ang, r: w.r, u: w.u }); if (w.trail.length > 16) w.trail.shift(); }
    }
    this.wisps = this.wisps.filter(w => w.t < w.life);
    for (const r of this.rocks) {
      r.t += dt;
      if (!r.down) { r.vu -= 1100 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.u += r.vu * dt; r.a += r.w * dt; if (r.u <= 0 && r.vu < 0) { r.u = 0; r.down = r.t; this.puff(r.x, r.y, 2, 0, 0, 8, 3, 0.4); } }
    }
    this.rocks = this.rocks.filter(r => !r.down || r.t - r.down < 1.2);
    for (const b of this.beams) {
      b.t += dt;
      if (b.follow) { const m = rkMuzzle(this.T.rig.J, 'R', true); b.x = m.x; b.y = m.y; b.u = m.u; }
      if (b.shape && b.blow && b.t < b.dur * 0.85) this.hurt(b.blow, [b.shape], b.got, b);
    }
    this.beams = this.beams.filter(b => b.t < b.dur);
    for (const q of this.sigils) {
      q.t += dt;
      if (q.t >= q.dur && !q.done) {
        q.done = true;
        this.pillars.push({ x: q.x, y: q.y, r: q.r, t: 0, seed: q.seed });
        FX.ring(q.x, q.y, 10, q.r * 1.1, '#a050ff', 0.35, 6); Cam.shake(3, 0.1);
        for (let i = 0; i < 6; i++) this.wispAt(q.x, q.y, q.r * 0.5);
        if (this.T.boss) Sfx.play('rkErupt');
      }
    }
    this.sigils = this.sigils.filter(q => !q.done);
    for (const q of this.pillars) q.t += dt;
    this.pillars = this.pillars.filter(q => q.t < 0.55);
    for (const h of this.hangs) {
      h.t += dt;
      if (h.t >= h.until) { this.shoot({ x: h.x, y: h.y, u: h.u }, h.a, { speed: 900, lane: h.L, blow: 'halo', col: 'hex', quiet: true }); h.gone = true; }
    }
    if (this.hangs.some(h => h.gone) && this.T.boss) Sfx.play('rkBlast', 1);
    this.hangs = this.hangs.filter(h => !h.gone);
    for (const q of this.rains) {
      q.t += dt;
      if (q.t >= q.dur && !q.hit) {
        q.hit = true;
        for (let i = 0; i < 8; i++) { const a = rand(TAU); this.sparks.push({ x: q.x, y: q.y, u: 4, vx: Math.cos(a) * rand(80, 240), vy: Math.sin(a) * rand(60, 170), vu: rand(80, 260), t: 0, life: rand(0.2, 0.4) }); }
        for (let i = 0; i < 5; i++) { const a = rand(TAU); this.puff(q.x + Math.cos(a) * 10, q.y + Math.sin(a) * 7, 4, Math.cos(a) * rand(30, 90), Math.sin(a) * rand(20, 60), rand(20, 50), rand(5, 8), 0.7); this.puffs[this.puffs.length - 1].hex = true; }
        this.scorch.push({ x: q.x, y: q.y, r: q.r * 0.5, t: 0, seed: rand(99) });
        FX.ring(q.x, q.y, q.r * 0.3, q.r, '#c080ff', 0.3, 6);
        Cam.shake(2.5, 0.1);
        if (this.T.boss) Sfx.play('rkShot');
      }
    }
    this.rains = this.rains.filter(q => q.t < q.dur + 0.05);
    for (const o of this.orbs) {
      o.t += dt;
      const k = Math.max(0, 1 - o.t / (o.life * 0.75));
      // once it stops drifting its reach is an ordinary warning, already as full as it had got
      if (!k && !o.fixed) { o.fixed = true; this.warn({ k: 'circle', x: o.x, y: o.y, r: o.r }, o.life); this.marks[this.marks.length - 1].t = o.t; }
      o.x += Math.cos(o.a) * o.sp * k * dt; o.y += Math.sin(o.a) * o.sp * k * dt;
      if (Math.random() < dt * 30) this.wispAt(o.x, o.y, 140, o);
      // it drags whoever is near it in toward it (never through a dodge)
      if (this.T.boss) for (const t of hostilesOf('foe')) {
        const d = Math.hypot(t.x - o.x, t.y - o.y);
        if (t.dead || d < 20 || d > 430 || (t.dashI || 0) > 0 || t.state === 'dash') continue;
        const pull = 95 * (1 - d / 430) * Math.min(1, o.t / 0.4);
        t.x -= (t.x - o.x) / d * pull * dt; t.y -= (t.y - o.y) / d * pull * dt;
      }
      if (o.t >= o.life) {
        o.gone = true;
        this.hurt('void', [{ k: 'circle', x: o.x, y: o.y, r: o.r }], new Set(), o);
        FX.ring(o.x, o.y, o.r, 8, '#a050ff', 0.3, 8); FX.ring(o.x, o.y, 10, o.r * 1.3, '#e0c0ff', 0.45, 6);
        for (let i = 0; i < 24; i++) this.wispAt(o.x, o.y, 30);
        this.scorch.push({ x: o.x, y: o.y, r: o.r * 0.55, t: 0, seed: rand(99) });
        Cam.shake(11, 0.35);
        if (this.T.boss) Sfx.play('rkVoid');
      }
    }
    this.orbs = this.orbs.filter(o => !o.gone);
  }
  // a loose wisp of dark energy in the world (not his aura): rising from (x, y) within r, or spiralling in to an orb
  wispAt(x, y, r, orb) {
    const a = rand(TAU), d = rand(0.3, 1) * r;
    this.puffs.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8, u: orb ? orb.u + rand(-10, 10) : rand(0, 30), vx: orb ? -Math.cos(a) * d * 1.6 : rand(-20, 20), vy: orb ? -Math.sin(a) * d * 1.3 : rand(-15, 15), vu: orb ? 0 : rand(60, 160), r: rand(2, 4), t: 0, life: rand(0.4, 0.7), seed: rand(99), hex: true });
  }

  // ---- drawing

  ground(g) {
    // scorch marks first, then the warnings over them
    const L = PixLayer.begin(g), SC2 = [PK('#120c08'), PK('#22170e'), PK('#33241a')];
    for (const s of this.scorch) {
      const X = Math.round(scrX(s.x, s.y) * ART_S), Y = Math.round(scrY(s.x, s.y) * ART_S), r = s.r * ART_S, fade = s.t > 4 ? Math.floor((s.t - 4) * 3) : 0;
      for (let y = -Math.ceil(r * TILT); y <= r * TILT; y++) for (let x = -Math.ceil(r); x <= r; x++) {
        const d = Math.hypot(x / r, y / (r * TILT)) + (hash2(x + Math.floor(s.seed), y, 3) - 0.5) * 0.3;
        if (d > 1) continue;
        const k = d < 0.4 ? 0 : d < 0.7 ? 1 : 2;
        if (k + fade < 3 && hash2(x, y, 9) > 0.15 + fade * 0.3) L.dot(X + x, Y + y, SC2[k]);
      }
    }
    // each round's shadow on the floor, small and broken, under where it flies
    for (const b of [...this.bullets, ...this.hangs]) {
      if (b.u < 3) continue;
      const X = Math.round(scrX(b.x, b.y) * ART_S), Y = Math.round(scrY(b.x, b.y) * ART_S), r = 5;
      for (let y = -2; y <= 2; y++) for (let x = -r; x <= r; x++) if (Math.hypot(x / r, y / 2.2) <= 1 && (x + y) % 2 === 0) L.dot(X + x, Y + y, SC2[0]);
    }
    // pools of shadow sliding over the floor: black, edged in his violet, the tail catching up as it stops
    for (const q of this.pools) {
      const k = clamp(q.t / q.dur, 0, 1), hk = smooth(k), tk = smooth(clamp((q.t - q.dur * 0.3) / (q.dur * 0.7), 0, 1)) * 0.92, out = clamp((q.t - q.dur - q.stay) / 0.4, 0, 1);
      const P = f => ({ X: scrX(lerp(q.x0, q.x1, f), lerp(q.y0, q.y1, f)) * ART_S, Y: scrY(lerp(q.x0, q.x1, f), lerp(q.y0, q.y1, f)) * ART_S });
      const a = P(tk), b = P(hk), r = 24 * ART_S, ex = b.X - a.X, ey = (b.Y - a.Y) / TILT, l2 = ex * ex + ey * ey || 1;
      for (let y = Math.floor(Math.min(a.Y, b.Y) - r * TILT); y <= Math.max(a.Y, b.Y) + r * TILT; y++) for (let x = Math.floor(Math.min(a.X, b.X) - r); x <= Math.max(a.X, b.X) + r; x++) {
        const u = clamp(((x - a.X) * ex + (y - a.Y) / TILT * ey) / l2, 0, 1), w = r * (0.55 + 0.45 * u), d = Math.hypot(x - a.X - ex * u, (y - a.Y) / TILT - ey * u) / w + (hash2(x, y, 31) - 0.5) * 0.16;
        if (d > 1 || hash2(x, y, 32) < out) continue;
        L.dot(x, y, d < 0.72 ? SH_POOL[0] : d < 0.9 ? SH_POOL[1] : (x + y) % 2 ? SH_POOL[2] : SH_POOL[1]);
      }
    }
    L.end();
    for (const k of this.marks) drawWarning(g, k.s, k.t / k.dur, RK_WARN);
    // the ghost's afterimages and echoes: on the floor's layer, under everyone, so they never hide a body; they glow
    for (const q of this.trails) { const a = 0.34 * (1 - q.t / q.life); if (q.spr) sprDraw(g, q.spr, q.spr.x, q.spr.y, { alpha: a }); }
    for (const e of this.echoes) {
      if (!e.spr) continue;
      const k = e.fired ? 1 - clamp((e.t - e.fire) / 0.34, 0, 1) : Math.min(1, e.t / 0.08), shiver = e.fired ? 0 : Math.round(Math.sin(e.t * 40 + e.seed) * clamp(e.t / e.fire, 0, 1) * 0.6);
      sprDraw(g, e.spr, e.spr.x + shiver / ART_S, e.spr.y, { alpha: 0.9 * k });
      g.save(); g.globalCompositeOperation = 'lighter'; sprDraw(g, e.spr, e.spr.x + shiver / ART_S, e.spr.y, { alpha: (0.14 + e.flash * 4) * k }); g.restore();
    }
    // the star's lines, burned into the street as each round passes: violet, flaring white as it all comes apart
    if (this.etches.length) {
      const L4 = PixLayer.begin(g), E = RK_ETCH;
      for (const q of this.etches) {
        const X0 = scrX(q.x0, q.y0) * ART_S, Y0 = scrY(q.x0, q.y0) * ART_S, X1 = scrX(q.x1, q.y1) * ART_S, Y1 = scrY(q.x1, q.y1) * ART_S, n = Math.ceil(Math.hypot(X1 - X0, Y1 - Y0));
        const grow = clamp(q.t / 0.2, 0, 1), fl = q.burn < 0 ? 0 : 1 - clamp(q.burn / 0.25, 0, 1), fade = q.burn < 0 ? 0 : clamp((q.burn - 0.2) / 1.2, 0, 1);
        for (let i = 0; i <= n * grow; i++) {
          if (hash2(i, Math.floor(q.x0), 7) < fade) continue;
          const X = Math.round(lerp(X0, X1, i / n)), Y = Math.round(lerp(Y0, Y1, i / n));
          L4.dot(X, Y, fl > 0.3 ? E[2] : E[1]); L4.dot(X, Y - 1, E[0]); L4.dot(X, Y + 1, E[0]);
          if (fl > 0.5) { L4.dot(X, Y - 2, E[0]); L4.dot(X, Y + 2, E[0]); }
        }
      }
      L4.end('lighter');
    }
    // the orb's reach, which moves with it
    for (const o of this.orbs) if (!o.fixed) drawWarning(g, { k: 'circle', x: o.x, y: o.y, r: o.r }, o.t / o.life, RK_WARN);
    // the crosshair lane: it follows him round, then locks and flickers
    if (this.track) { const T2 = this.track; if (!T2.locked || Math.floor(G.time * 20) % 2) drawWarning(g, T2.L, T2.k, RK_WARN); }
    // the sigils: a violet ring of runes turning in each, brighter as it comes
    if (this.sigils.length) {
      const L3 = PixLayer.begin(g), H = RK_HEX.map(PK);
      for (const q of this.sigils) {
        const X = scrX(q.x, q.y) * ART_S, Y = scrY(q.x, q.y) * ART_S, r = q.r * ART_S * 0.8, k = q.t / q.dur, n = 28;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + q.t * 1.5; if (hash2(i, Math.floor(q.seed)) < 0.25) continue; L3.dot(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * TILT), H[k > 0.7 ? 3 : 2]); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - q.t * 2; for (let j = 0; j < 4; j++) L3.dot(Math.round(X + Math.cos(a) * r * (0.35 + j * 0.12)), Math.round(Y + Math.sin(a) * r * TILT * (0.35 + j * 0.12)), H[k > 0.6 ? 2 : 1]); }
      }
      L3.end('lighter');
    }
    const L2 = PixLayer.begin(g);
    // the shadows of bombs in the air and of the big guns
    for (const b of this.bombs) { const X = Math.round(scrX(b.x, b.y) * ART_S), Y = Math.round(scrY(b.x, b.y) * ART_S); L2.oval(X, Y, 3, 1, PK('#0e0a08')); }
    L2.end();
  }
  // In the viewer what he leaves in the world is drawn with him (behind him and in front); in the game it is drawn
  // over everything by his own layer (RkLayer in rourke.js), and only the aura goes with him
  behind(g) { this.aura(g, false); if (!this.T.real) this.drawWorldBits(g, false); }
  front(g) { if (!this.T.real) this.drawWorldBits(g, true); this.aura(g, true); }
  // the aura is light, not paint: drawn in its own layer and added onto what's there, so the floor shows through it
  aura(g, front) {
    const T = this.T;
    if (!this.wisps.length) return;
    const L = PixLayer.begin(g), px = (x, y, u) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
    rkDrawWisps(L, T, this.wisps, px, front);
    L.end('lighter');
  }

  // front: those nearer than him, or (null) everything, with the airborne bits
  drawGlow(g, front) {
    const T = this.T, mine = q => front === null || (q.y > T.y) === front, px = (x, y, u) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)], glow = [];
    for (const b of this.bullets) if (mine(b)) {
      const [X, Y] = px(b.x, b.y, b.u), [dx, dy] = rkScreenDir(b);
      glow.push([X, Y, dx, dy, b.big ? 22 : 17, b.big ? 5.5 : 4.5, b.col === 'hex' ? 1 : 0]);
    }
    for (const h of this.hangs) if (mine(h)) {
      const [X, Y] = px(h.x, h.y, h.u), q = Math.hypot(Math.cos(h.a), Math.sin(h.a) * TILT) || 1;
      glow.push([X, Y, Math.cos(h.a) / q, Math.sin(h.a) * TILT / q, 22, 5.5, 1]);
    }
    if (!glow.length) return;
    // the glow round each round: stretched along it, strongest round its base, broken up toward its edge, added over
    // what's behind
      const GL = PixLayer.begin(g), W = [['#120802', '#2a1606', '#46260a'], ['#0e0418', '#200a3a', '#361460']].map(c => c.map(PK));
      for (const [X, Y, dx, dy, len, hw, k] of glow) {
        const a = len * 0.85, bb = hw * 2.3, R = Math.ceil(a + 2), cx = Math.round(X - dx * len * 0.15), cy = Math.round(Y - dy * len * 0.15);
        for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
          const f = x * dx + y * dy, sd = -x * dy + y * dx, d = Math.hypot(f / a, sd / bb);
          if (d > 1 || (d > 0.7 && (x + y) % 2)) continue;
          GL.dot(cx + x, cy + y, W[k][d < 0.4 ? 2 : d < 0.7 ? 1 : 0]);
        }
      }
      GL.end('lighter');
  }
  drawWorldBits(g, front) {
    // (the glow goes down first, under the rounds, so it lights what's round them and not the slugs themselves)
    this.drawGlow(g, front);
    // loose cannons: the same model as the ones in his hands
    for (const s of this.spinners) if (front === null || (s.y > this.T.y) === front) rkDrawProp(g, s, this.T);
    const T = this.T, L = PixLayer.begin(g), B0 = RK_BRASS.map(PK), B = B0, S = RK_SMOKE.map(PK), px = (x, y, u) => [Math.round(scrX(x, y) * ART_S), Math.round(scrY(x, y, u) * ART_S)];
    const mine = q => front === null || (q.y > T.y) === front;
    for (const gn of this.giants) if (mine(gn)) rkDrawGiant(L, gn, px);
    for (const b of this.bombs) if (mine(b)) (b.kind === 'casing' ? rkDrawCasing : rkDrawBomb)(L, b, px);
    const H = RK_HEX.map(PK);
    // rounds falling out of the sky (High Noon): a black-iron slug, nose down, over the last fifth of a second
    for (const q of this.rains) if (mine(q) && q.t > q.dur - 0.22 && q.t < q.dur) { const [X, Y] = px(q.x, q.y, 300 * (q.dur - q.t) / 0.22); rkDrawTracer(L, X, Y - 11, 0, -1, 40, 3, H, true, q.t, 60); rkDrawSlug(L, X, Y, 0, 1, 22, 5.5, H, true, q.t, -1); }
    // rounds hanging in the air: held dead still, pointing out (they used to bob and tremble, which read as jitter)
    for (const h of this.hangs) if (mine(h)) {
      const [X, Y] = px(h.x, h.y, h.u), q = Math.hypot(Math.cos(h.a), Math.sin(h.a) * TILT) || 1, dx = Math.cos(h.a) / q, dy = Math.sin(h.a) * TILT / q;
      rkDrawSlug(L, X, Y, dx, dy, 22, 5.5, H, true, h.t, dx > 0 ? -1 : 1);
    }
    // the orb: a black hole with a violet rim, specks of light spiralling into it; it shudders before it goes
    for (const o of this.orbs) if (mine(o)) {
      const k = o.t / o.life, sh = k > 0.8 ? Math.round(Math.sin(o.t * 80)) : 0, [X, Y] = px(o.x, o.y, o.u), r = Math.round(10 + k * 6);
      L.oval(X + sh, Y, r + 2, r + 2, H[2]); L.oval(X + sh, Y, r + 1, r + 1, H[1]); L.oval(X + sh, Y, r, r, PK('#050208'));
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + o.t * (3 + i % 3), d = r + 3 + ((i * 7 + Math.floor(o.t * 20)) % 9); L.dot(Math.round(X + Math.cos(a) * d), Math.round(Y + Math.sin(a) * d * 0.8), H[i % 3 === 0 ? 4 : 3]); }
    }
    // torn-up chunks of floor: dark stone with a lit top edge, tumbling
    for (const r of this.rocks) if (mine(r) && !(r.down && Math.floor((r.t - r.down) * 8) % 2 && r.t - r.down > 0.8)) {
      const [X, Y] = px(r.x, r.y, r.u), ST = ['#1c1610', '#3a2e22', '#5e4a36', '#b090e0'].map(PK), n = 4, pts = [];
      for (let i = 0; i < n; i++) { const a = r.a + i / n * TAU, rr = r.s * (0.7 + hash2(i, Math.floor(r.s * 10), 5) * 0.6); pts.push([X + Math.cos(a) * rr, Y + Math.sin(a) * rr * 0.8]); }
      L.poly(pts, ST[1]); L.poly(pts.map(([x, y]) => [X + (x - X) * 0.55, Y + (y - Y) * 0.55 - 1]), ST[2]);
      if (!r.down) L.dot(Math.round(X), Math.round(Y - r.s * 0.7), ST[3]);
    }
    if (front !== false) {
      for (const b of this.beams) rkDrawBeam(L, b, px);
      // pillars of dark energy where the sigils erupt: a jagged column, white-hot at the core, gone in half a second
      for (const q of this.pillars) {
        const [X, Y] = px(q.x, q.y, 0), k = q.t / 0.55, W = q.r * ART_S * 0.5 * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85), tk = Math.floor(q.t * 30);
        for (let h = 0; h < 110; h++) {
          const w = Math.round(W * (1 - h / 140) * (0.8 + hash2(h >> 2, tk, Math.floor(q.seed)) * 0.4));
          if (w < 1) continue;
          L.row(X - w, Y - h, w * 2, H[1]);
          if (w > 2) L.row(X - Math.round(w * 0.6), Y - h, Math.round(w * 1.2), H[2]);
          if (w > 4) L.row(X - Math.round(w * 0.25), Y - h, Math.round(w * 0.5), H[h % 7 < 4 ? 3 : 4]);
        }
      }
      // gun smoke: small, rough-edged and full of holes, thinning out as it rises
      for (const p of this.puffs) {
        const k = p.t / p.life, r = Math.max(1, Math.round(p.r * 0.7 * (0.6 + k * 0.8))), [X, Y] = px(p.x, p.y, p.u), c = k < 0.3 ? 3 : k < 0.6 ? 2 : 1, thin = 0.18 + k * 0.6, sd = Math.floor(p.seed * 7);
        for (let y = -r; y <= r; y++) for (let x = -r - 1; x <= r + 1; x++) {
          const d = (x * x) / ((r + 1) * (r + 1)) + (y * y) / (r * r) + (hash2(x + sd, y, 5) - 0.5) * 0.5;
          if (d > 1 || hash2(x + sd * 3, y + Math.floor(p.t * 10), 8) < thin) continue;
          L.dot(X + x, Y + y, p.hex ? H[Math.min(3, c)] : S[y < -r * 0.3 && x < 0 ? Math.min(3, c) : c - 1]);
        }
      }
      // bullets: a real slug, pointed and shaded, nose first, its base still glowing from the powder; behind it a
      // thin straight tracer that fades out (a ragged wisp for his dark rounds), and a soft glow round it
      for (const b of this.bullets) {
        const hex = b.col === 'hex', B = hex ? H : B0, [X, Y] = px(b.x, b.y, b.u), [dx, dy, pps] = rkScreenDir(b), len = b.big ? 22 : 17, hw = b.big ? 5.5 : 4.5;
        // (which side is its lit top is settled once, when it's fired, so it can't swap in flight)
        if (b.up === undefined) b.up = dx > 0 ? -1 : 1;
        // (the tracer starts at the muzzle: never longer than the way the round has come)
        const went = (b.trav || 0) / b.sp * pps, tail = Math.min(b.big ? 70 : 46, went);
        rkDrawTracer(L, X - dx * len * 0.5, Y - dy * len * 0.5, dx, dy, tail, b.big ? 3 : 2, B, hex, b.t, went);
        rkDrawSlug(L, X, Y, dx, dy, len, hw, B, hex, b.t, b.up);
      }
      for (const f of this.flashes) rkDrawFlash(L, f, px, f.col === 'hex' ? H : B0);
      for (const s of this.sparks) { const [X, Y] = px(s.x, s.y, s.u), k = s.t / s.life; L.dot(X, Y, B[k < 0.3 ? 4 : k < 0.6 ? 3 : 2]); }
    }
    L.end();
  }
}

// Which way a round goes on screen, from its true position (not rounded to pixels: rounded, the direction wobbled a few
// degrees every frame, and a round flying sideways kept swapping which side was its lit top). Returns [dx, dy, px per s]
function rkScreenDir(b) {
  const x0 = scrX(b.x, b.y), y0 = scrY(b.x, b.y, b.u), x1 = scrX(b.x + b.vx * 0.02, b.y + b.vy * 0.02), y1 = scrY(b.x + b.vx * 0.02, b.y + b.vy * 0.02, b.u + (b.vu || 0) * 0.02);
  const q = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
  return [(x1 - x0) / q, (y1 - y0) / q, q * ART_S / 0.02];
}

// Where the gap between a cannon's drum and its barrel is, for a muzzle m from rkMuzzle (fire and smoke spit out there)
function rkGap(m) { const b = (RK_BARREL + 0.6 - 3.4) * RK_GUN * AU; return { x: m.x - m.d.x * b, y: m.y - m.d.y * b, u: m.u - m.d.u * b }; }

// A muzzle flash, three frames long, pointing down the barrel as it shows on screen. Frame one: a narrow jet of fire
// straight out of the mouth, white-hot down its middle, a short petal to each side of the mouth, and a spit of fire
// out of each side of the drum's gap. Frame two: the jet has burst into a ragged ball of flame a little ahead of the
// mouth. Frame three: only its dull embers, breaking up. Pointed at you or away, the jet is short and the ball round.
function rkDrawFlash(L, f, px, B) {
  const [X, Y] = px(f.x, f.y, f.u), d = f.d, [X2, Y2] = px(f.x + d.x * 20, f.y + d.y * 20, f.u + d.u * 20), [X3] = px(f.x + 20, f.y, f.u);
  const q = Math.hypot(X2 - X, Y2 - Y) || 1, dx = (X2 - X) / q, dy = (Y2 - Y) / q, nx = -dy, ny = dx, fs = clamp(q / Math.max(1, Math.abs(X3 - X)), 0.3, 1);
  const st = Math.floor(f.t / 0.033), k = f.k, sd = Math.floor(f.seed * 10), J = (9 + 6 * k) * fs, W = 2.4 + 1.3 * k;
  const jet = (len, w0, from, to, col) => {
    const A = [], Z = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      if (t > to + 1e-6) break;
      const w = w0 * (t < 0.3 ? 0.6 + 0.4 * t / 0.3 : Math.pow((1 - t) / 0.7, 0.8)) * (1 + (hash2(i, sd) - 0.5) * 0.45), cx = X + dx * len * t, cy = Y + dy * len * t;
      if (t >= from) { A.push([cx + nx * w, cy + ny * w]); Z.push([cx - nx * w, cy - ny * w]); }
    }
    if (A.length > 1) L.poly([...A, ...Z.reverse()], col);
  };
  const blob = (cx, cy, r, col, n = 9) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + f.seed, rr = r * (0.7 + hash2(i, sd + st) * 0.55); P.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85]); } L.poly(P, col); };
  if (st === 0) {
    jet(J, W, 0, 1, B[2]); jet(J * 0.92, W * 0.6, 0, 1, B[3]); jet(J * 0.8, W * 0.28, 0, 0.75, B[4]);
    // the petals either side of the mouth
    for (const s of [-1, 1]) { const p = (2.5 + 1.8 * k) * (0.8 + hash2(s, sd) * 0.4); L.poly([[X + dx * 0.5 + nx * s * 1.2, Y + dy * 0.5 + ny * s * 1.2], [X + dx * 3.5 + nx * s * 1.2, Y + dy * 3.5 + ny * s * 1.2], [X + dx * 1.5 + nx * s * (W * 0.5 + p), Y + dy * 1.5 + ny * s * (W * 0.5 + p)]], B[3]); }
    L.oval(X, Y, Math.round(1 + k), Math.round(1 + k), B[4]);
    if (f.gun) {
      const g0 = rkGap(f.m), [GX, GY] = px(g0.x, g0.y, g0.u), g = 2.5 + 1.2 * k;
      for (const s of [-1, 1]) { L.poly([[GX - dx * 1.2, GY - dy * 1.2], [GX + dx * 1.2, GY + dy * 1.2], [GX + nx * s * g, GY + ny * s * g]], B[3]); L.dot(Math.round(GX + nx * s), Math.round(GY + ny * s), B[4]); }
    }
  } else if (st === 1) {
    const cx = X + dx * J * 0.55, cy = Y + dy * J * 0.55, r = (3.5 + 2 * k) * (0.75 + fs * 0.25);
    jet(J * 0.55, W * 0.5, 0, 1, B[2]);
    blob(cx, cy, r, B[2]); blob(cx - dx, cy - dy, r * 0.6, B[3], 7); L.dot(Math.round(cx - dx * 2), Math.round(cy - dy * 2), B[4]);
    if (f.gun) { const g0 = rkGap(f.m), [GX, GY] = px(g0.x, g0.y, g0.u); for (const s of [-1, 1]) L.dot(Math.round(GX + nx * s * 2), Math.round(GY + ny * s * 2), B[2]); }
  } else {
    const cx = X + dx * J * 0.68, cy = Y + dy * J * 0.68, r = Math.round((4 + 2 * k) * (0.75 + fs * 0.25));
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (x * x + y * y > r * r || hash2(x + sd, y, 31) < 0.6) continue;
      L.dot(Math.round(cx + x), Math.round(cy + y), hash2(x, y + sd, 32) > 0.8 ? B[2] : B[1]);
    }
  }
}

// A slug: pointed at the nose, flat at the base, len pixels long and hw half as wide, pointing along (dx, dy) on screen.
// A dark outline, lit from above, a glint along its top, and a base still hot from the powder. His dark rounds are
// the same slugs in black iron, lit violet from underneath by the energy in them, violet-hot at the base and the tip.
const RK_SLUG_OUT = ['#1a0e06', '#0a0610'].map(h => packRGB(...hexRGB(h))), RK_SLUG_IRON = ['#0c0b10', '#262230', '#443c54', '#8a80a0'].map(h => packRGB(...hexRGB(h)));
function rkDrawSlug(L, X, Y, dx, dy, len, hw, B, hex, t, up) {
  const h = len / 2, nose = hw * 1.9, nx = -dy, ny = dx, upS = Math.abs(ny) > 0.25 ? (ny < 0 ? 1 : -1) : up || (dx > 0 ? -1 : 1), R = Math.ceil(h + 2);
  const OUT = hex ? RK_SLUG_OUT[1] : RK_SLUG_OUT[0], IR = RK_SLUG_IRON;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const f = x * dx + y * dy, s = x * nx + y * ny;
    if (f < -h || f > h) continue;
    const w = f > h - nose ? hw * Math.sqrt(Math.max(0, 1 - ((f - (h - nose)) / nose) ** 2)) : f < -h + 1.2 ? hw - 0.8 : hw;
    if (Math.abs(s) > w) continue;
    const up = s * upS / w, edge = Math.abs(s) > w - 1.1 || f < -h + 1 || f > h - 1.1;
    let c;
    if (edge) c = OUT;
    else if (f < -h + 3.2) c = B[f < -h + 2 ? 4 : 3];                    // the hot base
    else if (hex) c = f > h - 2.4 ? B[3] : up > 0.3 && up < 0.75 && f > -h + 5 ? IR[3] : up > 0.1 ? IR[2] : up > -0.45 ? IR[1] : B[2];
    else c = up > 0.3 && up < 0.75 && f > -h + 5 ? B[4] : up > 0.2 ? B[3] : up > -0.35 ? B[2] : B[1];
    L.dot(X + x, Y + y, c);
  }
}
// The tracer behind a round: a thin line, brightest at the slug, thinning and breaking up as it fades. A dark round
// leaves a ragged wisp instead, curling and flickering.
// (where it breaks up is fixed along the round's path, so the gaps stay put as it flies on instead of flickering)
function rkDrawTracer(L, X, Y, dx, dy, n, w, B, hex, t, went = 0) {
  const nx = -dy, ny = dx, at = Math.floor(went);
  for (let i = 0; i < n; i++) {
    const k = i / n, ww = Math.max(1, Math.round(w * (1 - k * 0.9)));
    if (k > 0.45 && hash2(at - i, 3, 5) < (k - 0.45) * 1.6) continue;
    const curl = hex ? Math.sin(i * 0.35 - t * 26) * k * 3 : 0, cx = X - dx * i + nx * curl, cy = Y - dy * i + ny * curl;
    const c = hex ? B[k < 0.15 ? 3 : k < 0.5 ? 2 : 1] : B[k < 0.12 ? 4 : k < 0.4 ? 3 : k < 0.75 ? 2 : 1];
    for (let j = 0; j < ww; j++) { const o = j - (ww - 1) / 2; L.dot(Math.round(cx + nx * o), Math.round(cy + ny * o), c); }
  }
}

// A loose cannon (kicked, dropped, let go): drawn with the very model of the ones in his hands, so it's the same gun.
// s.u is the height of its grip; lying on its side, the grip sits as high as the gun is thick.
function rkPropAt(s) { const f = rkPropFrame(s); return { ...f, O: { x: s.x, y: s.y, u: s.u + (RK_LIE_U - 4) * clamp(s.roll || 0, 0, 1) } }; }
function rkPropMouth(s) {
  const { d, up, O } = rkPropAt(s), h = 1.8 * RK_GUN * AU;
  return { x: O.x + d.x * RK_GUN_W + up.x * h, y: O.y + d.y * RK_GUN_W + up.y * h, u: O.u + d.u * RK_GUN_W + up.u * h, d };
}
function rkDrawProp(g, s, T) {
  const { d, up, O } = rkPropAt(s);
  s.rig = s.rig || { ang: 0 };
  s.rig.ang = s.a;
  pixMon(g, { root: { x: s.x, y: s.y, u: 0 }, O, d, s: up }, 'A', RK_PROP, { rig: s.rig, m: { broke: !!(s.side && T.broke && T.broke['gun' + s.side]) }, cue: [Math.round(s.a * 20), Math.round((s.p || 0) * 20), Math.round((s.roll || 0) * 10), Math.round(O.u)].join(), fast: true, ...(T.lit || {}) });
}
// A spent casing: a short brass tube with a dark mouth, tumbling end over end in the air; once down it lies glowing
// violet at its base, brighter as its pop comes
function rkDrawCasing(L, b, px) {
  const [X, Y] = px(b.x, b.y, b.u + 3), B = RK_BRASS.map(PK), H = RK_HEX.map(PK), c = Math.cos(b.spin), n = Math.sin(b.spin) * (b.down ? 0.5 : 0.9), left = b.land + b.fuse - b.t;
  for (let i = -3; i <= 3; i++) for (let w = -1; w <= 1; w++) {
    const x = Math.round(X + c * i - n * w), y = Math.round(Y + n * i + c * w * 0.7);
    L.dot(x, y, i === 3 ? B[0] : i === -3 ? B[1] : w < 0 ? B[3] : w > 0 ? B[1] : B[2]);
  }
  if (b.down) { const hot = left < 0.35 ? (Math.floor(b.t * 20) % 2 ? 4 : 3) : 2; L.dot(Math.round(X - c * 3), Math.round(Y - n * 3), H[hot]); if (left < 0.35) L.oval(Math.round(X - c * 3), Math.round(Y - n * 3), 2, 1, H[2]); }
}
// A cartoon bomb: a round black body with a shine, a brass cap and a fizzing fuse.
function rkDrawBomb(L, b, px) {
  const [X, Y] = px(b.x, b.y, b.u + 8), IRON = ['#08080a', '#1a1a20', '#3a3a44', '#8a8a96'].map(PK), B = RK_BRASS.map(PK), left = b.land + b.fuse - b.t;
  const hot = left < 0.6 && Math.floor(b.t * 14) % 2;
  L.oval(X, Y, 7, 7, hot ? PK('#5a1810') : IRON[1]); L.oval(X - 1, Y - 1, 5, 5, hot ? PK('#8a2a18') : IRON[2]); L.oval(X - 3, Y - 3, 1, 1, IRON[3]);
  const cx = X + Math.round(Math.cos(b.spin) * 3), cy = Y - 6 + Math.round(Math.sin(b.spin) * 1);
  L.oval(cx, cy, 2, 1, B[1]); L.dot(cx, cy - 1, B[2]);
  const fuse = Math.max(1, Math.round(5 * left / (b.land + b.fuse)));
  for (let i = 1; i <= fuse; i++) L.dot(cx + Math.round(Math.sin(i + b.spin) * 1), cy - 1 - i, PK('#9a8a70'));
  L.dot(cx, cy - 2 - fuse, B[4]); L.dot(cx + 1, cy - 2 - fuse, B[3]); L.dot(cx - 1, cy - 3 - fuse, B[3]);
}
// The blast from the big gun: a straight shaft of brass light with hard, flickering edges and a white core,
// drawn as bands along the floor at the height of the gun's mouth.
function rkDrawBeam(L, b, px) {
  const B = (b.col ? RK_HEX : RK_BRASS).map(PK), k = b.t / b.dur, grow = Math.min(1, b.t / 0.07), fade = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1, c = Math.cos(b.a), n = Math.sin(b.a), tick = Math.floor(b.t * 30);
  if (fade <= 0) return;
  const len = b.len * grow, N = 28, P = [];
  for (let i = 0; i <= N; i++) { const f = len * i / N; P.push(px(b.x + c * f, b.y + n * f, b.u * (1 - f / b.len * 0.4))); }
  // its thickness is measured across the screen, so it's the same seen from any side
  const dx = P[N][0] - P[0][0], dy = P[N][1] - P[0][1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const band = (w, col, jag) => {
    const A = [], Z = [];
    P.forEach(([x, y], i) => { const ww = w * (i === 0 ? 0.45 : i === 1 ? 0.8 : 1) * (1 + (jag ? (hash2(i, tick, jag) - 0.5) * 0.4 : 0)); A.push([x + nx * ww, y + ny * ww]); Z.push([x - nx * ww, y - ny * ww]); });
    L.poly([...A, ...Z.reverse()], col);
  };
  const W = b.w / 2 * ART_S * 0.62 * fade;
  band(W, B[1], 3); band(W * 0.72, B[2], 4); band(W * 0.44, B[3], 5); if (fade > 0.4) band(W * 0.18, B[4], 0);
}

// Where a giant cannon's mouth is (world)
function rkGiantMouth(g) { const f = (RK_GIANT_L - g.recoil * 8) / ART_S; return { x: g.x + Math.cos(g.a) * f, y: g.y + Math.sin(g.a) * f, u: 40 }; }
const RK_GIANT_L = 84;   // art pixels from its grip to its mouth
// A giant copy of his hand cannon, floating at the height of a man's chest: a dark grip, a heavy frame with a drum
// and a bone skull, a long banded barrel with spikes along the top, a flared mouth with a pale rim. It fades in out
// of violet smoke and fades out the same way (dithered, never smooth).
function rkDrawGiant(L, g, px) {
  const IRON = ['#0b0a0e', '#1c1924', '#322c3e', '#4e4660', '#7a7090', '#c0b6d4'].map(PK), GRIP = ['#24160e', '#4e3020'].map(PK), BONE = ['#62565a', '#a89ca0', '#cabec2'].map(PK), VIO = ['#3c0f74', '#8a30e0', '#d8b4ff'].map(PK);
  const inK = clamp(g.t / 0.5, 0, 1), outK = clamp((g.t - g.fire - 0.6) / 0.6, 0, 1), show = inK * (1 - outK), bob = Math.sin(g.t * 3 + g.seed) * 3;
  const [X, Y] = px(g.x, g.y, 40 + bob), c = Math.cos(g.a), n = Math.sin(g.a) * TILT, l = Math.hypot(c, n) || 1, cx = c / l, cy = n / l, back = g.recoil * 8;
  const at = (f, w) => [Math.round(X + c * (f - back) - cy * w), Math.round(Y + n * (f - back) + cx * w)];
  const vis = (f, w) => show >= 1 || hash2(Math.floor(f), Math.floor(w) + 40, Math.floor(g.seed)) < show;
  // its shadow on the floor
  { const [sx, sy] = px(g.x, g.y, 0); for (let f = -20; f <= RK_GIANT_L; f += 2) L.dot(Math.round(sx + c * (f - back)), Math.round(sy + n * (f - back)), PK('#0e0a08')); }
  const thick = f => f < -8 ? 4 : f < 12 ? 8 : f > RK_GIANT_L - 7 ? 7 : 5;
  for (let f = -24; f <= RK_GIANT_L; f++) {
    const T = thick(f), band = f > 12 && f < RK_GIANT_L - 7 && (f - 12) % 14 < 3;
    for (let w = -T - (band ? 1 : 0); w <= T + (band ? 1 : 0); w++) {
      if (!vis(f, w)) continue;
      const [x, y] = at(f, w + (f < -8 ? (f + 8) * -0.35 : 0)), e = Math.abs(w) / (T + 1);
      let col;
      if (f < -8) col = GRIP[w < 0 ? 1 : 0];
      else if (w < -T * 0.55) col = IRON[band ? 5 : 4];
      else if (w > T * 0.6) col = IRON[0];
      else col = IRON[band ? 3 : e < 0.2 ? 3 : 2];
      L.dot(x, y, col);
    }
  }
  // the drum's flutes, the skull on the frame, spikes along the barrel, the mouth
  for (const f of [-2, 2, 6]) for (let w = -6; w <= 6; w += 2) if (vis(f, w)) { const [x, y] = at(f, w); L.dot(x, y, IRON[1]); }
  for (const [f, w, k] of [[0, -1, 2], [1, -1, 2], [0, 0, 1], [1, 0, 1], [0, 1, 0], [1, 1, 0]]) if (vis(f, w)) { const [x, y] = at(f + 3, w); L.dot(x, y, k === 0 ? IRON[0] : BONE[k]); }
  for (const f0 of [22, 40, 58]) for (let k = 0; k < 5; k++) for (let j = 0; j <= 4 - k; j++) if (vis(f0 + j, -k)) { const [x, y] = at(f0 + j - (4 - k) / 2, -6 - k); L.dot(x, y, IRON[k > 2 ? 5 : 4]); }
  for (let w = -8; w <= 8; w++) if (vis(RK_GIANT_L, w)) { const [x, y] = at(RK_GIANT_L, w); L.dot(x, y, Math.abs(w) >= 6 ? IRON[5] : IRON[0]); }
  // violet smoke curling off it while it fades in and out
  if (show < 1) for (let i = 0; i < 10; i++) { const f = hash2(i, Math.floor(g.t * 12), 3) * (RK_GIANT_L + 24) - 24, w = (hash2(i, Math.floor(g.t * 12), 4) - 0.5) * 22, [x, y] = at(f, w); L.dot(x, y, VIO[i % 3]); }
}

// Phase 2: his aura is wisps (the user: "a wispy animation around him"; the Saiyan-style auras didn't suit the game).
// Thin violet tendrils rise from all round his body, curl round him as they climb, and fade away above him, in a
// steady stream so it reads calm. Each trails a short tail; the head is brightest. They live in his frame, so they
// move and turn with him. Those on the far side of him draw behind him, the near ones in front. Added as light.
const RK_AURA = ['#12042a', '#2a0b58', '#4c1896', '#7c36d8', '#b474ff', '#ead4ff'].map(PK);
function rkDrawWisps(L, T, wisps, px, front) {
  const at = p => px(T.x + Math.cos(p.ang) * p.r, T.y + Math.sin(p.ang) * p.r, p.u);
  for (const w of wisps) {
    if ((Math.sin(w.ang) > 0) !== front) continue;
    const f = w.t / w.life, glow = Math.sin(Math.PI * Math.min(1, f * 1.15)), P = [...w.trail.map(at), at(w)], n = P.length;
    for (let j = 1; j < n; j++) {
      const c = Math.round(glow * (1.2 + 3 * j / n));
      if (c < 1) continue;
      L.line(P[j - 1][0], P[j - 1][1], P[j][0], P[j][1], RK_AURA[Math.min(5, c)]);
      // the newer half of the tail is two pixels thick
      if (j > n * 0.5) L.line(P[j - 1][0] + 1, P[j - 1][1], P[j][0] + 1, P[j][1], RK_AURA[Math.max(1, Math.min(5, c) - 1)]);
    }
    if (glow > 0.55) { const [x, y] = P[n - 1]; L.dot(x, y, RK_AURA[glow > 0.85 ? 5 : 4]); }
  }
}
