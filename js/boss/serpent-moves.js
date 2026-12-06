'use strict';
// The Living Sheath's set pieces (the user, 2026-12-03: "it definitely needs at least 20 attacks", then
// Millstone, then "build some more creative moves like that"). Each is a move in SPM with custom: true and
// run: its method below, its own acts, and whatever it leaves in the arena: a wave of mud, its old skin, or
// the sword lying somewhere (grip 'x': it has to go and get it back, the 'fetch' move).
//
//   first half (sword still in its back):  Hoop Roll, Playing Dead, Venom Wake, Mire Wave
//   with the sword:                        Javelin (tail), Sky Toss (jaws), Undertow (tail), Shed Husk (any)
//
// Millstone itself is in serpent.js (updateMill). The design is in tools/serpent/DESIGN.md.

const SP_AWAY = { wb: 0, wm: 0, wt: 0, ww: 1 };   // the sword is somewhere else, and the fight puts it there (swW)

Object.assign(SP_BLOWS, {
  hoop: { dmg: 24, shove: 680 }, feint: { dmg: 18, shove: 600, venom: 2, down: true }, wave: { dmg: 20, shove: 520, down: true },
  javelin: { dmg: 28, shove: 620, down: false }, husk: { dmg: 17, shove: 520, venom: 2 }, sky: { dmg: 30, shove: 700 }, under: { dmg: 19, shove: 460, down: false },
});
const SP_HOOP = { R: 37.4, v: 660, wall: 110, legs: 3 };                      // art px round; world px a second; how near the wall it turns; legs
const SP_FEIGN = { near: 300, wait: 4.2, tell: 0.45, r: 235 };                 // how near he comes before it springs; how long it waits; the warning; the burst
const SP_WAKE = { fast: 1.9, passes: 2, every: 0.14, life: 6.5, r: 40 };      // speed, passes across, how often it leaves a pool, how long they last
const SP_WAVE = { v: 430, thick: 66, gap: 0.6 };                                // the wall of mud: speed, thickness, and the second one's wait
const SP_JAV = { v: 1500, past: 180, min: 420, lock: 0.92 };                    // the thrown sword: speed, how far past him it carries, the least it flies, when it locks on
const SP_HUSK = { burst: 2.3, r: 210, away: 340 };                              // when the old skin bursts, how wide, and how far off the real one goes
const SP_SKY = { r: 112, track: 1.2, lock: 0.55, top: 1300, fall: 2600 };       // the sword out of the sky: its circle, how long the mark follows him, then stays
const SP_UNDER = { time: 3.6, r0: 540, r1: 170, turns: 1.15, from: 1.25, end: 4.9, cut: 62 };   // the spiral under the floor

// ------------------------------------------------------------------ the moves
Object.assign(SPM, {
  hoop: { needs: 'bare', far: 2000, aim: 0.85, hits: [], custom: true, run: 'runHoop', at: [[0.3, () => Sfx.play('spRattle')], [0.8, () => Sfx.play('spBite')]] },
  feign: { needs: 'bare', far: 2000, face: false, hits: [], custom: true, run: 'runFeign', at: [[0.25, () => Sfx.play('spHiss', 2)], [1.05, () => Sfx.play('spThud')]] },
  wake: { far: 2000, face: false, hits: [], custom: true, run: 'runWake', at: [[0.1, () => Sfx.play('spHood')]] },
  wave: { far: 420, aim: 0.48, hits: [], custom: true, run: 'runWave', at: [[0.45, () => Sfx.play('spHiss', 1)], [1.3, () => Sfx.play('spSlam')]] },
  javelin: { needs: 't', far: 900, aim: 0.9, hits: [], custom: true, run: 'runJavelin', at: [[0.45, () => Sfx.play('spRattle')], [1.12, () => Sfx.play('spWhip')]] },
  husk: { far: 2000, face: false, hits: [], custom: true, run: 'runHusk', at: [[0.2, () => Sfx.play('spScales')]] },
  toss: { needs: 'm', far: 600, aim: 0.6, hits: [], custom: true, run: 'runToss', at: [[0.4, () => Sfx.play('spGrind')], [0.95, () => Sfx.play('spWhip')]] },
  under: { needs: 't', far: 2000, face: false, hits: [], custom: true, run: 'runUnder', at: [[0.45, () => Sfx.play('spRattle')]] },
  // back for the sword, wherever it lies
  fetch: { far: 2000, face: false, hits: [], custom: true, run: 'runFetch', grip: 'm' },
});
SP_FIGHT.acts[0].sets.push(['hoop'], ['feign'], ['wake'], ['wave'], ['wake', 'strike'], ['hoop', 'spit']);
SP_FIGHT.acts[1].sets.push(['javelin'], ['husk'], ['toss'], ['under'], ['wave', 'cut']);
SP_FIGHT.acts[2].sets.push(['husk', 'lunge'], ['toss', 'spit'], ['javelin'], ['under', 'reap'], ['wave', 'wheel'], ['wake', 'cut'], ['mill', 'javelin']);
BOSSES.serpent.lab.splice(BOSSES.serpent.lab.indexOf('swapT'), 0, 'hoop', 'feign', 'wake', 'wave', 'javelin', 'husk', 'toss', 'under');

// ------------------------------------------------------------------ their movements
// the body as a hoop, its jaws on its own tail, rolled round by b.hoopTh (local art px, f forward, u up)
function spHoop(b, ch) {
  const R = SP_HOOP.R, cu = R + 9, th = b.hoopTh === undefined ? Math.PI : b.hoopTh;
  const at = q => { const a = th + q / R; return { f: R * Math.sin(a), s: 0, u: cu - R * Math.cos(a) }; };
  const pts = []; for (let i = 0; i < SP_N; i++) pts.push(at(9 + i * SP_SEG + 4));
  void ch;
  return { head: at(0), pts, yaw: 0, pitch: b.hpitch + angDiff(b.hpitch, th - Math.PI) };
}
Object.assign(SP_ACTS, {
  hoop: {
    name: 'Hoop Roll', phase: 1, loop: 99, fight: true, isNew: true, go: b => [b.rollD || 0, 0], hoop: spHoop,
    line: 'First half: it takes its own tail in its jaws and rolls across the arena like a wheel, off the wall and back at you.',
    keys: [{ t: 0, p: {} }, { t: 0.35, p: { hood: 0.8, lit: 0.6, jaw: 0.7, k: 6, sway: 0 } }, { t: 0.9, p: { k: 70 } }],
  },
  hoopOn: { name: 'Hoop Roll (rolling on)', phase: 1, loop: 99, fight: true, go: b => [b.rollD || 0, 0], hoop: spHoop, keys: [{ t: 0, p: { hood: 0.8, lit: 0.6, jaw: 0.7, k: 30, sway: 0 } }, { t: 0.2, p: { k: 70 } }] },
  feign: {
    name: 'Playing Dead', phase: 1, loop: 99, fight: true, isNew: true,
    line: 'First half: it shrieks and drops as if dead, curled on its coils with its jaws open. Come close, or hit it, and it bursts up.',
    keys: [
      { t: 0, p: {} },
      { t: 0.3, p: { hu: 84, hp: 0.6, hx: 22, hs: 0, hy: 0, nb: 1.1, hood: 1, jaw: 1, lit: 0.6, sway: 0, k: 11 }, e: 'snap' },
      { t: 1.05, p: { hx: 18, hs: -16, hu: 22, hp: -0.12, hy: -2.27, a0: 0.9, jaw: 0.6, hood: 0, lit: 0, rc: 25, coil: 1, nb: 0, k: 6 }, e: 'in' },
      { t: 2.6, p: { jaw: 0.66, hy: -2.35 } },
    ],
    live(b, ch, t) { if (t > 0.35 && t < 0.95) { ch.hs += Math.sin(t * 61) * 1.2; ch.hu += Math.sin(t * 47) * 0.8; } if (b.twitch) { ch.tu += Math.sin(t * 50) * 6; ch.tw = Math.max(ch.tw, 0.5); } },
    ev: [[1.08, b => { const m = b.mouth(); FX.dust(m.x, m.y, 6, null, { speed: 100, size: 8, color: SP_DUST, life: 0.6 }); Cam.shake(4, 0.25); }]],
  },
  wake: { ...SP_ACTS.travel, name: 'Venom Wake' },
  fetch: { ...SP_ACTS.travel, name: 'Back for the sword' },
  wave: {
    ...SP_ACTS.slam, name: 'Mire Wave', isNew: true, fight: true,
    line: 'It rears and slams its head and neck into the swamp, and a wall of mud rolls away across the arena. Dash through it.',
  },
  javelin: {
    name: 'Javelin', phase: 2, dur: 2.1, armed: true, torn: true, grip: 't', isNew: true, fight: true,
    line: 'Tail grip: the tail rears up behind its head with the sword pointing at you, and hurls it like a spear. Then it surges after it.',
    keys: [
      { t: 0, p: { ...SP_TAILED } },
      { t: 0.5, p: { tx: -16, ts: 6, tu: 112, tsy: 0, tsp: 0.12, tw: 1, hx: 40, hs: -22, hu: 46, hy: -0.3, hp: -0.1, hood: 0.9, lit: 0.8, rc: 24, k: 14, sway: 0 }, e: 'snap' },
      { t: 0.95, p: { tx: -26, tu: 118, tsp: 0.2 } },
      { t: 1.15, p: { tx: 70, ts: 4, tu: 64, tsp: -0.05, k: 60 }, e: 'in' },
      { t: 1.55, p: { tu: 30, tx: 30, k: 14 } },
      { t: 2.05, p: { tu: 8, tx: -30, ts: 40, tw: 0, hood: 0.4, lit: 0, rc: 27, k: 11, sway: 1, hx: 38, hs: -4, hu: 54, hy: 0 } },
    ],
  },
  husk: {
    name: 'Shed Husk', phase: 2, dur: 0.9, armed: true, torn: true, isNew: true, fight: true,
    line: 'It shudders and slips out of its skin. The empty skin stays where it was, while the snake slides off to strike from somewhere else, and then the skin bursts with venom.',
    keys: [{ t: 0, p: {} }, { t: 0.35, p: { hood: 1, lit: 0.5, jaw: 0.4, rc: 24, k: 18, sway: 0, hu: 60 } }, { t: 0.85, p: { hood: 0.8 } }],
    live(b, ch, t) { if (t < 0.82) { ch.hs += Math.sin(t * 70) * 1.5; ch.rc += Math.sin(t * 52) * 0.5; } },
  },
  toss: {
    name: 'Sky Toss', phase: 2, dur: 1.7, armed: true, torn: true, isNew: true, fight: true,
    line: 'Jaw grip: it dips its head and flings the sword straight up out of sight. A mark follows you; when it stops, the sword comes down on it point first.',
    keys: [
      { t: 0, p: {} },
      { t: 0.45, p: { hu: 30, hx: 48, hp: -0.55, hy: 0, hs: 0, sy: 0, sp: -0.3, hood: 0.8, lit: 0.5, rc: 24, k: 14, sway: 0 }, e: 'snap' },
      { t: 0.92, p: { hu: 92, hx: 32, hp: 1.15, sp: 1.2, jaw: 0.2, k: 48 }, e: 'in' },
      { t: 1.02, p: { jaw: 0.9 } },
      { t: 1.65, p: { hu: 56, hx: 38, hp: -0.1, jaw: 0.1, hood: 0.5, lit: 0.2, rc: 27, k: 11, sway: 0.6 }, e: 'out' },
    ],
  },
  under: {
    name: 'Undertow', phase: 2, dur: 6.1, armed: true, torn: true, grip: 't', isNew: true, fight: true,
    line: 'Tail grip: it drives the sword into the mud at the edge of the arena and drags it round in a spiral toward its coil, cutting up along the line.',
    keys: [
      { t: 0, p: { ...SP_TAILED } },
      { t: 0.5, p: { tx: -8, ts: 8, tu: 120, tsp: 1.25, tsy: Math.PI, tw: 1, hx: 40, hs: -14, hu: 50, hy: 0, hp: -0.1, hood: 1, lit: 0.9, rc: 23, k: 13, sway: 0 }, e: 'snap' },
      { t: 0.95, p: { tu: 126, tx: -12 } },
      { t: 1.15, p: { tx: 60, ts: 20, tu: -34, tsy: 0, tsp: -1.2, k: 40 }, e: 'in' },
      { t: 1.6, p: { k: 12 } },
      { t: 4.9, p: { tu: -34 } },
      { t: 5.25, p: { tu: 40, tx: 10, ts: 30, tsy: 1.4, tsp: 0.05, k: 16 }, e: 'snap' },
      { t: 6.0, p: { ...SP_TAILED, k: 11, lit: 0, rc: 27, sway: 1 } },
    ],
    live(b, ch) { if (b.fur) spLook(b, ch, b.fur, 1, 1.3); },
  },
});

// ------------------------------------------------------------------ the fight's side of them
const SPP = Serpent.prototype;
SPP.startCm = function (acts, o = {}) { return (this.cm = { acts, t: 0, ...o }); };
SPP.endCm = function () { const B = this.body; B.over = this.away ? SP_AWAY : null; B.navSlow = 1; B.noSword = false; B.fur = null; B.twitch = false; this.cm = null; };
SPP.warn = function (s, dur, style) { (this.cw || (this.cw = [])).push({ s, t: 0, dur, style }); };
// its body, wherever it is, hits whatever it runs into (only the first touch knocks down)
SPP.ram = function (S, D) {
  const B = this.body; if (!B.segs) return;
  S.ram = S.ram || new Map();
  for (const t of hostilesOf('foe')) {
    if (t.dead || (t.z || 0) > 50 || (S.ram.get(t) || 0) > G.simTime) continue;
    const q = B.segs.find(v => v.u < 100 && Math.hypot(v.x - t.x, v.y - t.y) < v.r + (t.r || 0));
    if (q && this.blow(t, D, { ang: angTo(q, t), shove: D.shove, down: S.ram.has(t) ? false : D.down })) S.ram.set(t, G.simTime + 0.7);
  }
};
// everything in a circle, once each
SPP.ring = function (x, y, r, D, got, z = 60) {
  for (const t of hostilesOf('foe')) {
    if (t.dead || got.has(t) || (t.z || 0) > z || Math.hypot(t.x - x, t.y - y) > r + (t.r || 0)) continue;
    if (this.blow(t, D, { ang: Math.atan2(t.y - y, t.x - x), shove: D.shove })) got.add(t);
  }
};
// what it does next with whatever holds the sword
SPP.follow = function (...ms) { this.endMove(); this.queue.unshift(...ms.filter(m => m)); this.gapT = 0.05; };

// ---- Hoop Roll
SPP.runHoop = function (dt) {
  const B = this.body, P = this.target(), S = this.cm || this.startCm(['hoop', 'hoopOn'], { ph: 'form', leg: 0, v: 0, gone: 0 });
  S.t += dt;
  const Z = AU * B.sc, leg = dir => { S.dir = dir; S.gone = 0; S.len = Math.max(60, pitRay(B.x, B.y, dir, SP_HOOP.wall)); B.rollD = 0; };
  if (S.ph === 'form') {
    B.hoopTh = Math.PI; B.rollD = 0;
    if (!S.warned && B.t > 0.2) { S.warned = true; this.warn(() => Shape.lane(B.x, B.y, B.dir, Math.max(60, pitRay(B.x, B.y, B.dir, SP_HOOP.wall)), 150), 0.7); }
    if (B.t >= 0.9) { S.ph = 'roll'; leg(B.dir); }
    return;
  }
  if (S.ph === 'roll') S.v = Math.min(SP_HOOP.v, S.v + SP_HOOP.v * dt / 0.3);
  else S.v = Math.max(0, S.v - SP_HOOP.v * dt / 0.45);
  const dx = Math.min(S.v * dt, Math.max(0, S.len - S.gone));
  S.gone += dx; B.rollD = S.gone / Z; B.hoopTh -= dx / (SP_HOOP.R * Z);
  this.ram(S, SP_BLOWS.hoop);
  if (S.v > 200 && Math.random() < 0.6) FX.dust(B.x, B.y, 1, S.dir + Math.PI, { speed: 120, up: 60, size: 7, color: SP_DUST, life: 0.4 });
  if ((S.rum = (S.rum || 0) + dx) > 260) { S.rum = 0; Sfx.play('spScales'); }
  if (S.ph === 'roll' && S.gone >= S.len - 1) {
    // off the wall, and back at him
    const w = { x: B.x + Math.cos(S.dir) * 80, y: B.y + Math.sin(S.dir) * 80 };
    Cam.shake(7, 0.3); Sfx.play('spThud'); FX.dust(w.x, w.y, 10, S.dir + Math.PI, { speed: 200, up: 120, size: 9, color: SP_DUST, life: 0.6 }); FX.ring(w.x, w.y, 8, 70, '#8a9a5a', 0.3, 4);
    // (it rolls on a little as it slows, but never over the wall)
    if (++S.leg >= SP_HOOP.legs) { S.ph = 'stop'; S.len = S.gone + Math.min(120, pitRay(B.x, B.y, S.dir, 75)); return; }
    const nd = angTo(B, P) + rand(-0.12, 0.12), here = { x: B.x, y: B.y };
    B.rollD = 0; this.play('hoopOn', nd, { at: here, blend: 0.01 });
    leg(nd); S.v *= 0.5;
    this.warn(() => Shape.lane(B.x, B.y, S.dir, Math.max(0, S.len - S.gone), 150), 0.3);
  }
  // it lets go of its tail and flops down into its coil
  if (S.ph === 'stop' && S.v <= 0) { Sfx.play('spThud'); Cam.shake(5, 0.25); FX.dust(B.x, B.y, 8, null, { speed: 150, size: 9, color: SP_DUST, life: 0.6 }); B.hoopTh = undefined; this.endMove(); }
};

// ---- Playing Dead
SPP.runFeign = function (dt) {
  const B = this.body, P = this.target(), S = this.cm || this.startCm(['feign'], { ph: 'down', hp0: this.hp, got: new Set() });
  S.t += dt;
  if (S.ph === 'down') {
    if (B.t > 1.2 && (dist(P, B) < SP_FEIGN.near || this.hp < S.hp0 || B.t > SP_FEIGN.wait)) {
      S.ph = 'tell'; S.t = 0; B.twitch = true; Sfx.play('spRattle');
      this.warn(Shape.circle(B.x, B.y, SP_FEIGN.r), SP_FEIGN.tell);
    }
  } else if (S.t >= SP_FEIGN.tell) {
    // it was never dead
    this.ring(B.x, B.y, SP_FEIGN.r, SP_BLOWS.feint, S.got);
    FX.ring(B.x, B.y, 30, SP_FEIGN.r, '#a8d030', 0.45, 7); FX.burst(B.x, B.y, 26, '#c2e040', { z: 20, speed: 420, up: 380, grav: 900, life: 0.7, size: 5 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(0.4), d = rand(110, 200); B.pool(B.x + Math.cos(a) * d, B.y + Math.sin(a) * d, 38, 4.5); }
    Cam.shake(8, 0.35); Sfx.play('spSpray'); Sfx.play('spHiss', 2);
    this.follow(this.fits('strike') ? 'strike' : 'lash');
  }
};

// ---- Venom Wake
SPP.wakePoint = function () {
  const h = this.body.J.head, P = this.target(), a = angTo(h, P), q = { x: P.x + Math.cos(a) * 380, y: P.y + Math.sin(a) * 380, r: 100 };
  pitClamp(q, 80);
  if (dist(q, h) < 260) { const b = a + pick([-1, 1]) * 1.6; q.x = P.x + Math.cos(b) * 380; q.y = P.y + Math.sin(b) * 380; pitClamp(q, 80); }
  return q;
};
SPP.runWake = function (dt) {
  const B = this.body, S = this.cm || this.startCm(['wake', 'travel', 'travelM', 'travelT'], { n: 0, drop: 0 });
  S.t += dt;
  if (!S.wp) {
    this.play(this.slither, B.dir, { blend: 0.3 });
    S.wp = this.wakePoint();
    const h = B.J.head; this.warn(Shape.lane(h.x, h.y, angTo(h, S.wp), dist(h, S.wp), 100), 0.55);
  }
  B.navTo = S.wp; B.navSlow = S.t < 0.5 ? 0.3 : SP_WAKE.fast;
  if ((S.drop += dt) > SP_WAKE.every && S.t > 0.5) {
    S.drop = 0; const p = B.J.pts[SP_N - 8];
    B.pool(p.x + rand(-12, 12), p.y + rand(-8, 8), SP_WAKE.r, SP_WAKE.life);
    if (Math.random() < 0.5) FX.burst(p.x, p.y, 2, '#c2e040', { z: 6, speed: 60, up: 120, grav: 700, life: 0.4, size: 4 });
  }
  if (S.t > 0.5) this.ram(S, SP_BLOWS.ram);
  if (dist(B.J.head, S.wp) < 140) { if (++S.n >= SP_WAKE.passes) { this.endMove(); return; } S.wp = this.wakePoint(); }
  if (S.t > 6.5) this.endMove();
};

// ---- Mire Wave
class SpWave {
  constructor(f, x, y, ang) { Object.assign(this, { f, x, y, ang, d: 0, t: 0, got: new Set(), dead: false }); }
  // the part of the front that is inside the arena
  band() {
    const c = Math.cos(this.ang), s = Math.sin(this.ang), fx = this.x + c * this.d, fy = this.y + s * this.d;
    // (the front is the line through f across the way it goes: q is the point of it nearest the middle)
    const k = (PIT.cx - fx) * -s + (PIT.cy - fy) * c, qx = fx - s * k, qy = fy + c * k, half2 = (PIT.R - 20) ** 2 - ((PIT.cx - qx) ** 2 + (PIT.cy - qy) ** 2);
    if (half2 <= 0) return null;
    const half = Math.sqrt(half2);
    return { x: qx + s * half, y: qy - c * half, len: half * 2, fx: qx, fy: qy, half };
  }
  update(dt) {
    this.t += dt; this.d += SP_WAVE.v * dt;
    const b = this.band();
    if (!b) { if (this.d > 200) this.dead = true; return; }
    const c = Math.cos(this.ang), s = Math.sin(this.ang);
    // mud thrown up all along the front
    for (let i = 0; i < 5; i++) {
      const k = rand(-b.half, b.half), x = b.fx - s * k, y = b.fy + c * k;
      FX.burst(x, y, 1, pick(['#3e3a26', '#5a5030', '#2e2a1c', '#8a7a4a']), { z: 2, speed: 80, up: rand(220, 340), grav: 900, life: 0.5, size: rand(4, 8), ang: this.ang, spread: 0.5 });
    }
    if (Math.random() < 0.6) { const k = rand(-b.half, b.half); FX.dust(b.fx - s * k, b.fy + c * k, 1, this.ang, { speed: 90, up: 50, size: 9, color: SP_DUST, life: 0.5 }); }
    const sh = Shape.lane(b.x, b.y, this.ang + Math.PI / 2, b.len, SP_WAVE.thick);
    for (const t of hostilesOf('foe')) {
      if (t.dead || this.got.has(t) || (t.z || 0) > 24 || !Shape.hits(sh, t)) continue;
      if (this.f.blow(t, SP_BLOWS.wave, { ang: this.ang, shove: SP_BLOWS.wave.shove })) this.got.add(t);
    }
  }
  draw(ctx) { const b = this.band(); if (b) Shape.draw(ctx, Shape.lane(b.x, b.y, this.ang + Math.PI / 2, b.len, SP_WAVE.thick), 1, '150,120,60'); }
}
SPP.runWave = function (dt) {
  const B = this.body, S = this.cm || this.startCm(['wave'], { got: new Set() });
  S.t += dt;
  if (!S.warned && B.t > 0.5) { S.warned = true; const p = B.point(122, 0); this.warn(Shape.circle(p.x, p.y, 118 * SP_FIGHT.reach), 0.82); }
  if (!S.hit && B.t >= 1.32) {
    S.hit = true; const p = B.point(122, 0);
    this.ring(p.x, p.y, 118 * SP_FIGHT.reach, SP_BLOWS.fall, S.got);
    (this.waves || (this.waves = [])).push(new SpWave(this, p.x, p.y, B.dir));
    if (this.act > 1) S.second = SP_WAVE.gap;
  }
  if (S.second !== undefined && (S.second -= dt) <= 0) { S.second = undefined; const p = B.point(122, 0); this.waves.push(new SpWave(this, p.x, p.y, B.dir)); Sfx.play('spSlam'); Cam.shake(5, 0.25); }
  if (B.done) this.endMove();
};

// ---- the sword away from it (thrown, tossed): where it is, and what it hits on the way
SPP.awayPose = function () {
  const a = this.away, B = this.body; if (!a) return;
  B.swW = { g: a.g, d: a.d, n: a.n }; B.over = SP_AWAY; B.wDur = 0.01;
};
SPP.stepAway = function (dt) {
  const a = this.away; if (!a) return;
  a.t += dt;
  const L = (10 + SP_BLADE) * AU, sink = SP_BLADE * 0.36 * AU, P = this.target();
  const side = { x: -Math.sin(a.ang), y: Math.cos(a.ang), u: 0 };
  // (the point goes into the ground at x, y, the blade at the slant it came in at: no snap on landing)
  const stick = (x, y, d) => {
    a.ph = 'stuck'; a.d = d; a.n = side;
    const tip = { x, y, u: -sink }; a.g = { x: tip.x - d.x * L, y: tip.y - d.y * L, u: tip.u - d.u * L };
    this.body.dig(x, y, 22); FX.dust(x, y, 6, null, { speed: 120, size: 8, color: SP_DUST, life: 0.5 }); FX.ring(x, y, 6, 56, '#8a9a5a', 0.25, 3); Sfx.play('spClang'); Sfx.play('spDig');
  };
  // out of the grip: for its first moments it turns from how it was held to how it flies, so it never jumps
  const ease = (d, n, time) => {
    const e = smooth(Math.min(1, a.t / time));
    if (e < 1 && a.d0) { d = spN({ x: lerp(a.d0.x, d.x, e), y: lerp(a.d0.y, d.y, e), u: lerp(a.d0.u, d.u, e) }); n = spN({ x: lerp(a.n0.x, n.x, e), y: lerp(a.n0.y, n.y, e), u: lerp(a.n0.u, n.u, e) }); }
    a.d = d; a.n = n;
  };
  if (a.ph === 'jav') {
    // thrown like a spear: point first at where he was, and on past. It flies nearly flat and noses down
    // as it comes in, so the slant it lands at is the slant it was already flying at.
    a.gone = Math.min(a.len, a.gone + SP_JAV.v * dt);
    const k = a.gone / a.len, c = Math.cos(a.ang), s = Math.sin(a.ang);
    const tip = { x: a.x0 + c * a.gone, y: a.y0 + s * a.gone, u: lerp(a.tu0, -sink, k * k) + 24 * Math.sin(Math.PI * k) };
    ease(spN({ x: c, y: s, u: lerp(-0.06, -0.66, k * k * k) }), side, 0.09);
    a.g = { x: tip.x - a.d.x * L, y: tip.y - a.d.y * L, u: tip.u - a.d.u * L };
    for (let q = 0.3; q <= 1; q += 0.35) { const p = { x: a.g.x + a.d.x * L * q, y: a.g.y + a.d.y * L * q }; this.ring(p.x, p.y, 46, SP_BLOWS.javelin, a.got, 70); }
    if (k >= 1) { stick(tip.x, tip.y, a.d); Cam.shake(6, 0.3); }
  } else if (a.ph === 'up') {
    // flung straight up, end over end, out of sight
    a.g = { ...a.g, u: a.g.u + 1500 * dt }; a.spin += 16 * dt;
    ease({ x: Math.cos(a.spin) * Math.cos(a.ang), y: Math.cos(a.spin) * Math.sin(a.ang), u: Math.sin(a.spin) }, side, 0.12);
    a.mark.x += (P.x - a.mark.x) * Math.min(1, dt * 4); a.mark.y += (P.y - a.mark.y) * Math.min(1, dt * 4);
    if (a.g.u > SP_SKY.top) { a.ph = 'hang'; a.t = 0; }
  } else if (a.ph === 'hang') {
    // a mark follows him, then stops
    a.mark.x += (P.x - a.mark.x) * Math.min(1, dt * 4); a.mark.y += (P.y - a.mark.y) * Math.min(1, dt * 4);
    if (a.t > SP_SKY.track) { a.ph = 'lock'; a.t = 0; Sfx.play('spHiss', 0); }
  } else if (a.ph === 'lock') {
    if (a.t > SP_SKY.lock) { a.ph = 'fall'; a.t = 0; a.d = { x: Math.cos(a.ang) * 0.1, y: Math.sin(a.ang) * 0.1, u: -0.995 }; a.g = { x: a.mark.x - a.d.x * L, y: a.mark.y - a.d.y * L, u: SP_SKY.top }; }
  } else if (a.ph === 'fall') {
    a.g = { ...a.g, u: a.g.u - SP_SKY.fall * dt };
    if (a.g.u + a.d.u * L <= -sink) {
      this.ring(a.mark.x, a.mark.y, SP_SKY.r, SP_BLOWS.sky, new Set());
      stick(a.mark.x, a.mark.y, a.d);
      FX.ring(a.mark.x, a.mark.y, 10, SP_SKY.r * 1.15, '#8a9a5a', 0.4, 6); FX.dust(a.mark.x, a.mark.y, 14, null, { speed: 260, up: 160, size: 10, color: SP_DUST, life: 0.7 }); Cam.shake(10, 0.4); Sfx.play('spSlam');
    }
  }
};

// ---- Javelin
SPP.runJavelin = function (dt) {
  const B = this.body, P = this.target(), S = this.cm || this.startCm(['javelin']);
  S.t += dt;
  // a line from it to him, until it locks on
  if (!S.warned && B.t > 0.4) { S.warned = true; this.warn(() => S.T ? null : Shape.lane(B.x, B.y, angTo(B, P), dist(B, P) + SP_JAV.past, 70), SP_JAV.lock - 0.4, 'next'); }
  if (!S.T && B.t >= SP_JAV.lock) {
    S.T = { x: P.x, y: P.y };
    const a = angTo(B, S.T); this.warn(Shape.lane(B.x, B.y, a, Math.min(dist(B, S.T) + SP_JAV.past, pitRay(B.x, B.y, a, 50)), 70), 1.12 - SP_JAV.lock);
  }
  if (!this.away && B.t >= 1.12 && S.T) {
    // let go
    const o = B.swOut, L = (10 + SP_BLADE) * AU, x0 = o ? o.g.x + o.d.x * L : B.x, y0 = o ? o.g.y + o.d.y * L : B.y, ang = Math.atan2(S.T.y - y0, S.T.x - x0);
    const len = Math.max(80, Math.min(Math.max(SP_JAV.min, Math.hypot(S.T.x - x0, S.T.y - y0) + SP_JAV.past), pitRay(x0, y0, ang, 50)));
    this.away = { ph: 'jav', t: 0, x0, y0, tu0: o ? o.g.u + o.d.u * L : 120, ang, len, gone: 0, g: o ? o.g : { x: x0, y: y0, u: 120 }, d: o ? o.d : { x: 1, y: 0, u: 0 }, n: o ? o.n : { x: 0, y: 0, u: 1 }, d0: o && o.d, n0: o && o.n, got: new Set() };
    this.grip = 'x'; B.grip = 'x';
  }
  // then it surges after it
  if (this.away && this.away.ph === 'stuck' && B.t > 1.45) { this.fetchFast = true; this.follow('fetch'); }
  else if (B.done && !this.away) this.endMove();
};

// ---- Sky Toss
SPP.runToss = function (dt) {
  const B = this.body, P = this.target(), S = this.cm || this.startCm(['toss']);
  S.t += dt;
  if (!this.away && B.t >= 1.0) {
    const o = B.swOut;
    this.away = { ph: 'up', t: 0, g: o ? { ...o.g } : { x: B.x, y: B.y, u: 160 }, d: o ? o.d : { x: 0, y: 0, u: 1 }, n: o ? o.n : { x: 0, y: 1, u: 0 }, d0: o && o.d, n0: o && o.n, ang: B.dir, spin: Math.PI / 2, mark: { x: P.x, y: P.y } };
    this.grip = 'x'; B.grip = 'x';
  }
  // while it's up there, it bites; then it goes and gets it
  if (B.done) this.follow(this.fits('strike') ? 'strike' : 'lash', 'fetch');
};

// ---- Undertow
SPP.runUnder = function (dt) {
  const B = this.body, P = this.target(), S = this.cm || this.startCm(['under'], { cutT: 0, hit: new Map() });
  S.t += dt;
  const t = B.t;
  if (t >= 1.15 && !S.down) {
    S.down = true; B.noSword = true;
    const p = B.point(60, 20); B.dig(p.x, p.y, 26); B.hole(p.x, p.y, 12); FX.dust(p.x, p.y, 10, null, { speed: 180, up: 120, size: 9, color: SP_DUST, life: 0.6 }); Cam.shake(8, 0.3); Sfx.play('spDig');
    S.c = { x: B.x, y: B.y }; S.s = pick([-1, 1]); S.a0 = angTo(S.c, P) - S.s * 2.2;
    S.trail = { pts: [], age: 0, keep: 99, seed: rand(99), venom: false }; B.trails.push(S.trail);
  }
  if (S.down && !S.up && t >= SP_UNDER.from) {
    const k = clamp((t - SP_UNDER.from) / SP_UNDER.time, 0, 1), r = lerp(SP_UNDER.r0, SP_UNDER.r1, smooth(k) * 0.4 + k * 0.6), a = S.a0 + S.s * SP_UNDER.turns * TAU * k;
    let x = S.c.x + Math.cos(a) * r, y = S.c.y + Math.sin(a) * r;
    const dc = Math.hypot(x - PIT.cx, y - PIT.cy), lim = PIT.R - 60;
    if (dc > lim) { x = PIT.cx + (x - PIT.cx) * lim / dc; y = PIT.cy + (y - PIT.cy) * lim / dc; }
    B.fur = { x, y, st: 'go', ang: a + S.s * Math.PI / 2, t: 0 };
    // only the point shows, raked back like a fin, cutting through the mud ahead of the mound
    const L = (10 + SP_BLADE) * AU, c = Math.cos(B.fur.ang), sn = Math.sin(B.fur.ang), d = spN({ x: -c * 0.62, y: -sn * 0.62, u: 0.78 });
    const tip = { x: x + c * 10, y: y + sn * 10, u: L * 0.36 + Math.sin(t * 19) * 2 };
    B.swW = { g: { x: tip.x - d.x * L, y: tip.y - d.y * L, u: tip.u - d.u * L }, d, n: { x: -sn, y: c, u: 0 } };
    if (!S.fin) { S.fin = true; B.over = SP_AWAY; B.wDur = 0.01; B.noSword = false; FX.dust(x, y, 10, null, { speed: 170, up: 140, size: 9, color: SP_DUST, life: 0.6 }); Sfx.play('spDig'); }
    const tp = S.trail.pts, last = tp[tp.length - 1];
    if (!last || Math.hypot(x - last.x, y - last.y) > 10) tp.push({ x, y });
    if (Math.random() < 0.5) FX.dust(x, y, 1, B.fur.ang + Math.PI, { speed: 90, up: 70, size: 6, color: SP_DUST, life: 0.5 });
    // the blade cuts up out of the mound as it goes
    if ((S.cutT += dt) > 0.15) {
      S.cutT = 0; Sfx.play('spBurst', 0);
      FX.dust(x, y, 3, null, { speed: 120, up: 160, size: 7, color: SP_DUST, life: 0.45 });
    }
    for (const q of hostilesOf('foe')) {
      if (q.dead || (q.z || 0) > 30 || (S.hit.get(q) || 0) > G.simTime || Math.hypot(q.x - x, q.y - y) > SP_UNDER.cut + (q.r || 0)) continue;
      if (this.blow(q, SP_BLOWS.under, { ang: B.fur.ang, shove: SP_BLOWS.under.shove })) S.hit.set(q, G.simTime + 0.6);
    }
  }
  if (S.down && !S.up && t >= SP_UNDER.end) { S.up = true; B.fur = null; B.over = null; B.swW = null; B.noSword = true; for (const tr of B.trails) tr.keep = tr.age + 1.4; }
  if (S.up && B.noSword && t >= 5.1) { B.noSword = false; const p = B.point(60, 20); B.dig(p.x, p.y, 22); Sfx.play('spDig'); }
  if (B.done) this.endMove();
};

// ---- Shed Husk
class SpHusk {
  constructor(f) {
    const B = f.body, h = (this.h = new SpBody(B.x, B.y, { scale: B.sc, dir: B.dir, quiet: true }));
    h.real = true; h.torn = B.torn; h.noSword = true;
    h.loc = B.loc.map(p => ({ ...p })); h.x = B.x; h.y = B.y; h.ang = B.ang; h.hyaw = B.hyaw; h.hpitch = B.hpitch;
    h.build({ ...B.ch });
    Object.assign(this, { f, t: 0, x: B.x, y: B.y, got: new Set(), dead: false, burst: false });
    f.warn(Shape.circle(B.x, B.y, SP_HUSK.r), SP_HUSK.burst);
  }
  update(dt) {
    this.t += dt;
    if (!this.burst && this.t >= SP_HUSK.burst) {
      this.burst = true;
      const f = this.f, B = f.body;
      f.ring(this.x, this.y, SP_HUSK.r, SP_BLOWS.husk, this.got);
      FX.ring(this.x, this.y, 20, SP_HUSK.r, '#a8d030', 0.45, 7); FX.burst(this.x, this.y, 30, '#c2e040', { z: 30, speed: 380, up: 420, grav: 900, life: 0.8, size: 5 });
      for (let i = 0; i < 16; i++) FX.bit(this.x + rand(-90, 90), this.y + rand(-50, 50), { z: rand(10, 60), vz: rand(80, 200), life: rand(0.6, 1.1), grav: 300, cols: ['#d8d0b0', '#a89a70', '#6a6040'] });
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rand(0.5), d = rand(60, 150); B.pool(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, 40, 4.5); }
      Cam.shake(7, 0.3); Sfx.play('spSpray'); Sfx.play('spPeel');
    }
    if (this.t > SP_HUSK.burst + 0.4) this.dead = true;
  }
  draw(ctx) {
    // (an empty skin: dull and papery, and a little see-through)
    const a = (this.t < SP_HUSK.burst ? 0.8 : Math.max(0, 1 - (this.t - SP_HUSK.burst) / 0.35)) * Math.min(1, 0.6 + this.t);
    if (a > 0.01) this.h.draw(ctx, { tint: { color: '#9a8f68', a: 0.32 + 0.12 * Math.min(1, this.t / 0.6) }, alpha: a, eyeBright: 0 });
  }
}
SPP.runHusk = function (dt) {
  const B = this.body, P = this.target(), S = this.cm || this.startCm(['husk', 'travel', 'travelM', 'travelT'], { ph: 'shiver' });
  S.t += dt;
  if (S.ph === 'shiver' && B.t >= 0.8) {
    (this.husks || (this.husks = [])).push(new SpHusk(this));
    Sfx.play('spShed'); for (let i = 0; i < 10; i++) { const p = B.J.pts[Math.floor(rand(SP_N))]; FX.bit(p.x, p.y, { z: p.u, vz: rand(40, 120), life: rand(0.5, 0.9), grav: 300, cols: ['#d8d0b0', '#a89a70'] }); }
    const a = angTo(P, B) + pick([-1, 1]) * 1.7;
    S.wp = { x: P.x + Math.cos(a) * SP_HUSK.away, y: P.y + Math.sin(a) * SP_HUSK.away, r: 120 }; pitClamp(S.wp, 80);
    S.ph = 'go'; S.t = 0; this.play(this.slither, B.dir, { blend: 0.15 });
  }
  if (S.ph === 'go') {
    B.navTo = S.wp; B.navSlow = 2.3;
    if (dist(B.J.head, S.wp) < 130 || S.t > 1.3) this.follow(this.grip === 'm' ? 'cut' : this.grip === 't' ? 'chop' : 'strike');
  }
};

// ---- back for the sword
SPP.runFetch = function (dt) {
  const B = this.body, a = this.away, S = this.cm || this.startCm(['fetch', 'millCatch'], { ph: 'go' });
  S.t += dt;
  // (once it has bitten the sword it isn't away any more, but the pickup plays on to the end)
  if (!a && S.ph !== 'catch') { this.fetchFast = false; this.endMove(); return; }
  // (it goes to the grip itself, so the head arrives right over it)
  if (a) S.at = { x: a.ph === 'stuck' ? a.g.x : a.mark ? a.mark.x : a.g.x, y: a.ph === 'stuck' ? a.g.y : a.mark ? a.mark.y : a.g.y };
  const at = S.at;
  if (S.ph === 'go') {
    const dh = dist(B.J.head, at);
    B.navTo = at; B.navSlow = a.ph !== 'stuck' ? (dh < 320 ? 0.2 : 0.9) : this.fetchFast ? 2.3 : 1.2;
    if (this.fetchFast) this.ram(S, SP_BLOWS.ram);
    if ((a.ph === 'stuck' && dh < SP_PICK.near) || S.t > 6) {
      const { at: p } = this.stopHere('fetch');
      S.ph = 'catch'; S.t = 0;
      this.play('millCatch', angTo(p, at), { at: p, gather: 0.8, blend: 0.25 });
    }
  } else {
    if (!S.caught && B.t >= SP_PICK.bite) { S.caught = true; S.d0 = a.d; this.away = null; B.over = null; B.swW = null; this.fetchFast = false; Sfx.play('spBite'); Cam.shake(3, 0.15); }
    this.pullStep(S, at);
    if (B.done) this.endMove();
  }
};

// ------------------------------------------------------------------ the sword in flight, drawn clean
// A thrown or spinning sword leaves a short smear behind it, like the hunter's sword: a pale fan where it
// turns and thin speed lines where it travels, so it reads as one blade moving, not a stick strobing.
const spN = v => { const l = Math.hypot(v.x, v.y, v.u) || 1; return { x: v.x / l, y: v.y / l, u: v.u / l }; };
const SP_TRAIL = { life: 0.12, smear: [214, 220, 196], core: [242, 244, 228], edge: [255, 255, 246], a: 0.14 };
SPP.swordFlying = function () {
  const a = this.away, M = this.mill;
  if (a) return a.ph === 'jav' || a.ph === 'up' || a.ph === 'fall';
  return !!M && !M.stuck && (M.ph === 'fly' || ((M.ph === 'spin' || M.ph === 'home') && M.w > 2));
};
// A sword that has left it (thrown, tossed, spinning in the middle, lying in the mud) is drawn as its own
// small sprite: the body's sprite only reaches so far round the body, and a sword out past it was cut off.
const SP_SWORD_KIT = {
  ...SP_KIT, name: "The serpent's sword", box: [110, 120, 100], packed: null,
  paint(M, J, K, f) { spSword(M, J.sword, K); M.flush(); spSwordDetail(M, J.sword, K, f); },
};
SPP.loose = function () { const B = this.body; return B.J && B.J.sword && B.holder === 'w' && B.swW ? B.J.sword : null; };
SPP.drawLoose = function (ctx, SW) {
  const L = (10 + SP_BLADE) * AU, mid = { x: SW.g.x + SW.d.x * L * 0.45, y: SW.g.y + SW.d.y * L * 0.45 };
  const low = Math.min(SW.g.u, SW.g.u + SW.d.u * L);
  const r = (n, k = 40) => Math.round(n * k), J = { root: { x: mid.x, y: mid.y, u: Math.max(0, low - 20) }, sword: SW, sc: this.body.sc };
  J.O = J.root;
  const rig = this.swRig || (this.swRig = { ang: 0 });
  pixMon(ctx, J, G.settings.style, SP_SWORD_KIT, {
    rig, ...this.body.lit, tint: null, fast: true, eyeBright: 1, alpha: this.alpha,
    cue: [r(SW.d.x), r(SW.d.y), r(SW.d.u), r(SW.n.x), r(SW.n.y), r(SW.n.u), r(SW.g.u - J.root.u, 1), r(SW.coat || 0, 8)].join(),
  });
};
SPP.drawTrail = function (ctx) {
  const B = this.body, T = this.trail || (this.trail = []), now = G.simTime;
  // sampled as it's drawn, once a frame, from the sword exactly where it's drawn
  if (this.swordFlying() && B.J && B.J.sword && (!T.length || T[T.length - 1].t !== now)) {
    const i = B.bladeAt(0.12), p = B.bladeAt(1); T.push({ inner: { x: i.x, y: i.y, u: i.z }, tip: { x: p.x, y: p.y, u: p.z }, t: now });
  }
  while (T.length && now - T[0].t > SP_TRAIL.life) T.shift();
  if (T.length < 2) return;
  const S = ART_S, C = SP_TRAIL, col = (c, a) => packRGB(c[0], c[1], c[2], a * 255);
  const pts = T.map(s => ({ tx: scrX(s.tip.x, s.tip.y) * S, ty: scrY(s.tip.x, s.tip.y, s.tip.u) * S, ix: scrX(s.inner.x, s.inner.y) * S, iy: scrY(s.inner.x, s.inner.y, s.inner.u) * S, k: 1 - clamp((now - s.t) / C.life, 0, 1) }));
  // a smooth curve through the samples (as the hunter's smear), so a spin is an arc, not a few straight cuts
  const raw = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 0; j < 4; j++) {
      const t = j / 4, q = { k: lerp(p[1].k, p[2].k, t) };
      for (const c of ['tx', 'ty', 'ix', 'iy']) { const [a, b, d, e] = p.map(v => v[c]); q[c] = 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }
      raw.push(q);
    }
  }
  raw.push(pts[pts.length - 1]);
  const L = PixLayer.begin(ctx), along = (p, f) => [p.ix + (p.tx - p.ix) * f, p.iy + (p.ty - p.iy) * f];
  const line = (x0, y0, x1, y1, c, w = 1) => { const m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let j = 0; j <= m; j++) L.row(Math.round(x0 + (x1 - x0) * j / m), Math.round(y0 + (y1 - y0) * j / m), w, c); };
  // where it turns: a fan between the blade's last few places, brightest at the edge, stepping out toward the tail
  for (let i = 0; i < raw.length - 1; i++) {
    const a = raw[i], b = raw[i + 1], q = Math.ceil(Math.min(a.k, b.k) * 3) / 3;
    if (q <= 0) continue;
    L.poly([along(a, 1), along(b, 1), along(b, 0.5), along(a, 0.5)], col(C.smear, C.a * q));
    L.poly([along(a, 1), along(b, 1), along(b, 1 - 0.2 * b.k), along(a, 1 - 0.2 * a.k)], col(C.core, 0.35 * q));
    const e = along(a, 1), f = along(b, 1); line(e[0], e[1], f[0], f[1], col(b.k > 0.5 ? C.edge : C.core, b.k > 0.5 ? 0.95 : 0.6));
  }
  // where it travels: thin speed lines trailing back from the blade, the length of how far it went
  const n = raw[raw.length - 1], o = raw[0], vx = n.ix - o.ix, vy = n.iy - o.iy, v = Math.hypot(vx, vy);
  if (v > 18) {
    const px = -vy / v, py = vx / v;
    for (const [f, off, len, a] of [[0, 0, 1, 0.8], [0.35, 2.5, 0.75, 0.55], [0.35, -2.5, 0.75, 0.55], [0.8, 1.5, 0.5, 0.4]]) {
      const [x, y] = along(n, f), x0 = x + px * off, y0 = y + py * off;
      for (let j = 0; j < 3; j++) { const k0 = j / 3, k1 = (j + 1) / 3; line(x0 - vx * len * k0, y0 - vy * len * k0, x0 - vx * len * k1, y0 - vy * len * k1, col(j ? C.core : C.edge, a * 0.8 * (1 - k0))); }
    }
  }
  L.end('source-over');
};

// ---- picking the sword back up (after any throw, and Millstone): its jaws are on the grip (millCatch, hg),
// it bites, then draws the blade straight back out of the mud along the line it went in, and only then
// swings it up into its jaws. The pull lifts where the jaws are held (hgAt) along the blade.
const SP_PICK = { near: 105, bite: 0.6, pull: [0.63, 0.98], clear: 30 };
SPP.pullStep = function (S, at) {
  const B = this.body;
  if (!S.caught || !S.d0) return;
  if (!S.pull) { if (B.holder !== 'm' || !B.hgAt) return; S.pull = { base: { ...B.hgAt } }; }
  const k = smooth(clamp((B.t - SP_PICK.pull[0]) / (SP_PICK.pull[1] - SP_PICK.pull[0]), 0, 1)), dist = k * (SP_BLADE * 0.38 * AU + SP_PICK.clear);
  const Z = AU * B.sc, c = Math.cos(B.ang), n = Math.sin(B.ang), v = { x: -S.d0.x, y: -S.d0.y, u: -S.d0.u }, q = S.pull.base;
  B.hgAt = { ...q, f: q.f + (v.x * c + v.y * n) * dist / Z, s: q.s + (-v.x * n + v.y * c) * dist / Z, u: q.u + v.u * dist / Z };
  // mud as it starts to come, and again as the point comes clear
  if (k > 0.02 && !S.pullA) { S.pullA = true; Sfx.play('spTear'); FX.dust(at.x, at.y, 6, null, { speed: 110, up: 60, size: 8, color: SP_DUST, life: 0.6 }); }
  if (k > 0.9 && !S.pullB) { S.pullB = true; const s = B.bladeAt(1); if (s) { FX.dust(s.x, s.y, 8, null, { speed: 150, up: 120, size: 8, color: SP_DUST, life: 0.6 }); B.dig(s.x, s.y, 14); } Sfx.play('spDig'); }
};

// ------------------------------------------------------------------ every frame, and drawn on the ground
SPP.stepExtras = function (dt) {
  if (this.cw) { for (const w of this.cw) w.t += dt; this.cw = this.cw.filter(w => w.t < w.dur); }
  this.stepAway(dt);
  if (this.waves) { for (const w of this.waves) w.update(dt); this.waves = this.waves.filter(w => !w.dead); }
  if (this.husks) { for (const h of this.husks) h.update(dt); this.husks = this.husks.filter(h => !h.dead); }
  if (this.cm && this.cm.t > 15 && this.state === 'move') this.endMove();   // (never stuck in one)
};
SPP.drawExtras = function (ctx) {
  for (const w of this.cw || []) { const s = typeof w.s === 'function' ? w.s() : w.s; if (s) Shape.draw(ctx, s, w.style === 'next' ? 1 : clamp(w.t / w.dur, 0, 1), undefined, w.style || 'solid'); }
  for (const w of this.waves || []) w.draw(ctx);
  const a = this.away;
  if (a && a.mark && ['up', 'hang', 'lock', 'fall'].includes(a.ph)) Shape.draw(ctx, Shape.circle(a.mark.x, a.mark.y, SP_SKY.r), a.ph === 'up' || a.ph === 'hang' ? clamp(a.t / SP_SKY.track, 0, 0.8) * (a.ph === 'up' ? 0.3 : 1) : 1);
};
SPP.stopExtras = function () {
  this.waves = []; this.husks = []; this.cw = []; this.trail = [];
  const a = this.away;
  // a sword still in the air comes down where it is
  if (a && a.ph !== 'stuck') {
    const L = (10 + SP_BLADE) * AU, sink = SP_BLADE * 0.36 * AU, p = a.mark && a.ph !== 'jav' ? a.mark : { x: a.g.x + a.d.x * L, y: a.g.y + a.d.y * L };
    a.ph = 'stuck'; a.d = { x: 0.1, y: 0, u: -0.995 }; a.n = { x: 0, y: 1, u: 0 }; a.g = { x: p.x - a.d.x * L, y: p.y, u: L - sink };
  }
};
