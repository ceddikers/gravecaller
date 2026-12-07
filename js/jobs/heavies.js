'use strict';
// Plan 17 step 10: a second heavy attack for three of each path's strings (the user's pick, 2026-12-08: "Both,
// finishers extra"). Each opens at a level; on the Path tab of the Throne he picks the old or the new one for each
// string, free, whenever he likes. Light, heavy (L-H), two lights and a heavy (L-L-H), three lights and a heavy
// (L-L-L-H). The four-light heavy attack stays the weapon's own.
//   Gloamblade   Night Lance (12)  a thrust; the shadow blade shoots out 270 in a straight line. Counters
//                Dusk Cleave (16)  an overhead cleave; a line of shadow blade opens along the floor in front and
//                                  bursts up a moment later
//                Black Star  (19)  the user's: he stands still and holds his shadow hand up; a black star forms at
//                                  his fingertips and slowly pulls enemies in, then closes into his fist; then he hops
//                                  forward and drives the fist down into the floor, and it bursts there in black fire
//   Mourncaller  Grave Snare (12)  the scythe driven down; pale hands come up under what is in front and hold the
//                                  small ones. Counters
//                Procession  (16)  a wide sweep, and a line of pale breath walks on from it
//                Last Rites  (19)  three rings of pale breath, one after another, further each time; the last one
//                                  uses up grave threads for more damage

// ---------------------------------------------------------------- numbers
// (lvl: the level it opens at. The rest are as any heavy attack's, with each one's own extra below)
const HEAVY = {
  gloam: {
    1: { lvl: 12, id: 'GN1', name: 'NIGHT LANCE', wind: 0.14, hold: 0.03, active: 0.1, rec: 0.4, span: 0.36, range: 270, mult: 3.0, stagger: 10, kb: 240, tier: 3, step: 24, counter: true },
    2: { lvl: 16, id: 'GN2', name: 'DUSK CLEAVE', wind: 0.16, hold: 0.05, active: 0.09, rec: 0.46, span: 1.3, range: 150, mult: 2.2, stagger: 10, kb: 200, tier: 3, step: 20,
      line: { len: 320, w: 64, delay: 0.35, mult: 1.8, stagger: 8 } },
    // (active: how long the hand is held out; it bursts at the end of it. ahead: how far in front of him his palm is, where the star is.
    // r: the burst. pull: how far it reaches, and how fast the small ones are pulled at first and at the end. clench:
    // how far through the hold it stops pulling and closes into his fist.
    // slam: the hop at the end (up to leap toward the cursor), and how far in front of where he lands the arm hits)
    3: { lvl: 19, id: 'GN3', name: 'BLACK STAR', wind: 0.2, hold: 0.04, active: 1.3, rec: 0.01, mult: 7.5, stagger: 22, kb: 480, tier: 4, plant: true, hitAt: 1,
      star: { ahead: 40, r: 170, pull: 300, v0: 90, v1: 380, clench: 0.8 }, slam: { leap: 70, ahead: 44 } },
  },
  mourn: {
    1: { lvl: 12, id: 'MN1', name: 'GRAVE SNARE', wind: 0.15, hold: 0.03, active: 0.09, rec: 0.42, span: 1.1, range: 200, mult: 2.8, stagger: 10, kb: 1, tier: 3, plant: true, counter: true, snare: 1.4 },
    2: { lvl: 16, id: 'MN2', name: 'PROCESSION', wind: 0.14, hold: 0.03, active: 0.12, rec: 0.36, span: 2.4, range: 140, mult: 1.8, stagger: 8, kb: 120, tier: 3, step: 20,
      wave: { len: 340, w: 170, speed: 620, mult: 2.0, stagger: 8 } },
    3: { lvl: 19, id: 'MN3', name: 'LAST RITES', wind: 0.24, hold: 0.08, active: 0.08, rec: 0.6, mult: 1.8, stagger: 10, kb: 260, tier: 4, plant: true,
      rites: { r: [120, 180, 240], gap: 0.22, thread: 0.6 } },
  },
};
const STRINGS = { 1: 'L-H', 2: 'L-L-H', 3: 'L-L-L-H' };
// what each does, in plain words (the Throne's tips)
const HEAVY_SAY = {
  GN1: H => [`A thrust. The shadow blade shoots out ${H.range} in a straight line and hits everything on it.`, ['DAMAGE', `× ${H.mult}`], ['COUNTERS', 'Yes: start it while a blue diamond shows']],
  GN2: H => [`An overhead cleave in front of you. A line of shadow blade ${H.line.len} long opens on the floor in front of you and bursts ${H.line.delay} s later.`, ['DAMAGE', `× ${H.mult}, then × ${H.line.mult} on the line`]],
  GN3: H => [`You stand still and hold your shadow hand up for ${H.active} s. A black star forms at your fingertips and pulls small enemies within ${H.star.pull} in toward you, then closes into your fist. Then you hop forward up to ${H.slam.leap} and slam it into the floor, where it bursts.`, ['DAMAGE', `× ${H.mult} to everything within ${H.star.r} of where it hits`], ['WATCH OUT', 'You can be hit while your hand is up']],
  MN1: H => [`The scythe is driven down. Pale hands come up under enemies in front of you, out to ${H.range}, and hold small ones in place for ${H.snare} s.`, ['DAMAGE', `× ${H.mult}`], ['COUNTERS', 'Yes: start it while a blue diamond shows']],
  MN2: H => [`A wide sweep. A line of pale breath ${H.wave.w} wide walks on from it, out to ${H.wave.len}, and hits each enemy once.`, ['DAMAGE', `× ${H.mult}, then × ${H.wave.mult} from the line`]],
  MN3: H => [`Three rings of pale breath, one after another, out to ${H.rites.r.join(', ')}. The last one uses up each enemy's grave threads.`, ['DAMAGE', `× ${H.mult} for each ring that reaches it, + × ${H.rites.thread} for each grave thread`]],
};

// the new one for string n on this path, if it is open and picked
const heavyOpen = n => { const j = JOB.on, H = j && HEAVY[j][n]; return H && G.save && G.save.level >= H.lvl ? H : null; };
const heavyOn = n => { const H = heavyOpen(n); return H && G.save.heavy && G.save.heavy[n] ? H : null; };
{
  const smashFor1 = smashFor;
  smashFor = n => heavyOn(n) || smashFor1(n);
}

// ---------------------------------------------------------------- poses and slashes
{
  // Black Star: the free hand drawn in to his chest with the blade held low behind, then thrown up high and forward
  // (the user's sketch) and held there, straining, while the star pulls at his fingertips
  const BS_G = pz({ st: stn(10, -3, 0, 0, [9, -5], [-8, 5]), crouch: 10, leanF: 0, twist: -0.4, hR: { f: -12, s: 18, u: 44 }, hL: { f: 6, s: -8, u: 72 }, bYaw: 2.7, bPitch: -0.45 });
  const BS_S = pz({ st: stn(9, 4, 6, 2, [13, -5], [-9, 5]), crouch: 13, leanF: 0.3, twist: 0.6, hR: { f: -10, s: 18, u: 42 }, hL: { f: 34, s: -4, u: 100 }, bYaw: 2.7, bPitch: -0.45 });
  const BS_F = pz({ st: stn(8.5, 4, 6, 2, [13, -5], [-9, 5]), crouch: 15, leanF: 0.3, twist: 0.62, hR: { f: -10, s: 19, u: 40 }, hL: { f: 32, s: -4, u: 104 }, bYaw: 2.7, bPitch: -0.45 });
  // the slam (the user's): a little hop forward with the arm thrown higher, then swung down into the floor
  const BS_A = pz({ st: stn(12, -2, -2, 0, [8, -5], [-8, 5]), crouch: 4, leanF: 0.05, twist: 0.5, hR: { f: -12, s: 18, u: 46 }, hL: { f: 16, s: -4, u: 118 }, bYaw: 2.7, bPitch: -0.45 });
  const BS_D = pz({ st: stn(6, 3, 8, 4, [13, -5], [-8, 4, 1]), crouch: 24, leanF: 0.62, twist: 0.5, hR: { f: -10, s: 20, u: 40 }, hL: { f: 34, s: -4, u: 4 }, bYaw: 2.7, bPitch: -0.45 });
  Object.assign(AP, {
    GN3S: { G: BS_F, A: BS_A, S: BS_D, F: mod(BS_D, { crouch: 21, leanF: 0.55 }), E: BS_G },
    GN1: { G: AP.LASH.G, S: AP.LASH.S, F: AP.LASH.F },
    GN2: { G: AP.HEAVY.G, S: AP.HEAVY.S, F: AP.HEAVY.F, E: AP.HEAVY.E },
    GN3: { G: BS_G, S: BS_S, F: BS_F, strikeT: 0.12, holdF: true, shake: 0.7 },
    MN1: AP.MH1,
    MN2: { G: AP.ML1.G, S: AP.ML1.S, F: AP.ML1.F },
    MN3: AP.MH3,
  });
  Object.assign(SLASHES, {
    GN2: { ...SLASHES.HEAVY, w: 54, cols: LSK.gloam, shade: true },
    MN2: { ...SLASHES.ML1, w: 46, big: true },
  });
  SHOW_BLADE = new RegExp(SHOW_BLADE.source.replace('GH\\d|', 'GH\\d|GN3S|GN\\d|MN\\d|'));
}

// Black Star's slam: its own attack, started when the hand has been up long enough (pos: none, a hop toward the
// cursor, not onto an enemy)
const GN3S = { id: 'GN3S', wind: 0.08, hold: 0, air: 0.2, active: 0.06, rec: 0.5, leap: HEAVY.gloam[3].slam.leap, height: 34, pos: 'none', mult: HEAVY.gloam[3].mult, stagger: 22, kb: 480, tier: 4 };

// ---------------------------------------------------------------- in a fight
{
  const P0 = Player.prototype;
  const hit0 = P0.doHit, up0 = P0.update;
  const H = (j, n) => HEAVY[j][n];
  const inCone = (p, a) => Shape.cone(p.x, p.y, p.atkAng, a.span, a.range);
  // a small one held where it stands (as Dread Howl's stun)
  const holdStill = (e, t) => {
    if (e.state === 'air' || e.state === 'down' || e.state === 'getup' || e.state === 'spawn') return;
    if (e.kit && e.stop) e.stop(); else { e.move = null; if (e.rig) e.rig.paw = null; }
    e.state = 'stumble'; e.t = 0; e.react = t;
  };

  P0.doHit = function (a) {
    const G1 = H('gloam', 1), G2 = H('gloam', 2), G3 = H('gloam', 3), M1 = H('mourn', 1), M2 = H('mourn', 2), M3 = H('mourn', 3);
    if (a === G3) { this.bsSlam = true; return; }
    if (a === GN3S) { this.starBurst(G3); return; }
    if (a === M3) { this.ritesStart(a); return; }
    hit0.call(this, a);
    const ang = this.atkAng;
    if (a === G1) {
      G.projectiles.push(new NightLance(this, ang, a.range));
      Sfx.play('hvLance');
    } else if (a === G2) {
      const x = this.x + Math.cos(ang) * 40, y = this.y + Math.sin(ang) * 40;
      G.projectiles.push(new DuskLine(this, x, y, ang, a.line));
      FX.crack(this.x + Math.cos(ang) * 70, this.y + Math.sin(ang) * 70, 50);
      Sfx.play('hvCleave');
    } else if (a === M1) {
      const shape = inCone(this, a);
      for (const e of G.enemies) {
        if (!verLive(e) || !Shape.hits(shape, e)) continue;
        if (hangSmall(e)) { holdStill(e, a.snare); JobFX.add('pin', { e, life: a.snare }); }
        bskBreath(e.x, e.y, 6, 4, { life: 0.6 });
      }
      for (let i = 0; i < 6; i++) { const q = ang + rand(-0.5, 0.5), d = rand(60, a.range); bskBreath(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, 4, 2, { life: 0.5, dr: rand(20, 34) }); }
      FX.ring(this.x + Math.cos(ang) * 30, this.y + Math.sin(ang) * 30, 10, 60, '#c8c0dc', 0.3, 6);
      Sfx.play('hvSnare');
    } else if (a === M2) {
      G.projectiles.push(new PaleWalk(this, this.x, this.y, ang, a.wave));
      Sfx.play('hvProcession');
    }
  };

  // ---- Black Star: the pull while his hand is out, and the burst
  P0.starAt = function () { const a = H('gloam', 3); return { x: this.x + Math.cos(this.atkAng) * a.star.ahead, y: this.y + Math.sin(this.atkAng) * a.star.ahead }; };
  P0.update = function (dt) {
    up0.call(this, dt);
    // the hand has been up long enough: the hop and the slam, the star carried down with the arm
    if (this.bsSlam) { this.bsSlam = false; const st = this.star; if (this.state === 'attack' && !this.dead) { this.startAttack(GN3S, 'smash', false); this.star = st; Sfx.play('hvStarHop'); } }
    const a = this.atk, S3 = H('gloam', 3);
    if (this.state === 'attack' && a === GN3S && !this.dead) return;
    if (this.state !== 'attack' || a !== S3 || this.dead) { this.star = null; return; }
    const T = atkTimes(a), S = a.star;
    if (this.t < T.h) return;
    if (!this.star) {
      // the hand goes out: the star opens in front of it
      const c = this.starAt();
      this.star = new BlackStar(this, c.x, c.y, a);
      G.projectiles.push(this.star);
      Sfx.play('hvStarOpen');
    }
    if (this.t >= T.act) return;
    const c = { x: this.star.cx, y: this.star.cy }, k = clamp((this.t - T.h) / (T.act - T.h), 0, 1), v = lerp(S.v0, S.v1, k * k);
    // (the user's) at the end it stops pulling and closes into his fist, and only then does he hop
    if (k >= S.clench) { if (!this.star.clenched) { this.star.clenched = true; Sfx.play('hvStarClench'); } return; }
    for (const e of G.enemies) {
      if (!verLive(e)) continue;
      const d = dist(e, c);
      if (d > S.pull + (e.r || 0)) continue;
      // the small ones are drawn in, faster as it grows; they stop at its heart (bosses and the heavy ones stand)
      if (hangSmall(e)) {
        const to = angTo(e, c), go = d < (e.r || 24) + 30 ? 0 : Math.min(v, d * 6);
        e.kx = Math.cos(to) * go; e.ky = Math.sin(to) * go;
      }
    }
  };

  P0.starBurst = function (a) {
    const c = { x: this.x + Math.cos(this.atkAng) * a.slam.ahead, y: this.y + Math.sin(this.atkAng) * a.slam.ahead }, S = a.star, x = c.x, y = c.y, shape = Shape.circle(x, y, S.r), dmg = this.atkP * a.mult;
    let first = null;
    for (const e of [...G.enemies]) {
      if (e.dead || (e.z || 0) > 70 || !Shape.hits(shape, e)) continue;
      if (!this.strike(e, dmg, { ...a, ang: angTo(c, e) }, false)) continue;
      first = first || e;
      // (thrown out from the star, not away from him: a hit is pushed away from the hunter otherwise)
      if (hangSmall(e) && !e.dead) { const q = dist(e, c) < 8 ? rand(TAU) : angTo(c, e); e.kx = Math.cos(q) * a.kb; e.ky = Math.sin(q) * a.kb; }
    }
    this.strikeRoom(shape, a, true, true);
    if (first) { this.landFinisher(a); this.aftercut(shape, dmg, a); this.bondFinisher(first, shape, dmg, a); }
    feel(a.tier, first);
    if (this.star) { this.star.cx = x; this.star.cy = y; this.star.Z = 4; this.star.burst(); } else new BlackStar(this, x, y, a).burst();
    Cam.shake(first ? 14 : 11, 0.4); Cam.punch(0.05);
    Sfx.play('hvStarBoom');
  };

  // ---- Last Rites: three rings, one after another
  P0.ritesStart = function (a) {
    const R = a.rites;
    R.r.forEach((r, i) => G.projectiles.push(new RiteRing(this, this.x, this.y, r, i * R.gap, a, i === R.r.length - 1)));
    Sfx.play('hvRites');
  };
}

// ---------------------------------------------------------------- Night Lance
// The shadow blade thrown out from his hand to its whole length in a straight line, then drawn back: a band of black
// fire, widest near him and thinning to a point, that shoots out, holds a moment and goes back into the blade.
class NightLance {
  constructor(p, ang, len) { Object.assign(this, { p, ang, len, t: 0, life: 0.34, x: p.x, y: p.y, z: 0, dead: false, team: 'none', seed: rand(9) }); }
  update(dt) {
    this.t += dt; if (this.t > this.life) this.dead = true;
    this.x = this.p.x + Math.cos(this.ang) * this.len * 0.5; this.y = this.p.y + Math.sin(this.ang) * this.len * 0.5;
    if (this.t < 0.1 && Math.random() < 0.6) { const d = rand(40, this.len); bskBurnCut(this.p.x + Math.cos(this.ang) * d, this.p.y + Math.sin(this.ang) * d, 40, rand(TAU), rand(20, 34), { w: 2, life: 0.18 }); }
  }
  draw(ctx) {
    if (!window.bskShadeBand) return;
    const k = this.t / this.life, out = easeOut(clamp(k / 0.22, 0, 1)) * (1 - smooth(clamp((k - 0.6) / 0.4, 0, 1))), L2 = this.len * out;
    if (L2 < 8) return;
    const p = this.p, c = Math.cos(this.ang), n = Math.sin(this.ang), x0 = p.x + c * 22, y0 = p.y + n * 22, N = 14, z = 40;
    const P = (s, o, zz) => [scrX(x0 + c * s - n * o, 0), scrY(0, y0 + n * s + c * o, zz)];
    const outE = [], innE = [];
    for (let i = 0; i <= N; i++) {
      const s = i / N * L2, w = 9 * (1 - i / N) ** 0.7 + 1;
      outE.push(P(s, 0, z + w)); innE.push(P(s, 0, z - w));
    }
    const L = PixLayer.begin(ctx);
    window.bskShadeBand(L, outE, innE, G.time * 16, this.seed, 1.2 - k);
    L.end();
  }
}

// ---------------------------------------------------------------- Dusk Cleave
// A line opens along the floor where the cleave came down: first a dark crack running out with a violet glint, then
// the shadow blade's black fire stands up out of the whole length of it and everything on it is hit once.
class DuskLine {
  constructor(p, x, y, ang, L) { Object.assign(this, { p, x0: x, y0: y, x, y, z: 0, ang, L, t: 0, dead: false, team: 'none', went: false, seed: rand(9) }); this.pts = []; for (let s = 0; s <= L.len; s += 20) this.pts.push([s, s ? rand(-7, 7) : 0]); }
  at(s, o) { const c = Math.cos(this.ang), n = Math.sin(this.ang); return [this.x0 + c * s - n * o, this.y0 + n * s + c * o]; }
  update(dt) {
    const L = this.L, p = this.p;
    this.t += dt;
    const q = this.at(L.len * 0.5, 0); this.x = q[0]; this.y = q[1];
    if (!this.went && this.t >= L.delay) {
      this.went = true;
      const shape = Shape.lane(this.x0, this.y0, this.ang, L.len, L.w);
      let first = null;
      for (const e of [...G.enemies]) if (verLive(e) && Shape.hits(shape, e) && p && !p.dead && p.strike(e, p.atkP * L.mult, { id: 'GN2L', stagger: L.stagger, kb: 160, tier: 3, ang: this.ang }, false)) first = first || e;
      p.strikeRoom(shape, { stagger: L.stagger, tier: 3 });
      for (let s = 30; s < L.len; s += 50) { const a = this.at(s, rand(-10, 10)); bskBurnCut(a[0], a[1], 30, Math.PI / 2 + rand(-0.3, 0.3), rand(50, 70), { w: 4, life: 0.3 }); }
      FX.bitBurst(this.x, this.y, 10, 14, { speed: 260, up: 360, life: 0.6, cols: ['#9a70ff', '#3a1a86', '#7a6c62'] });
      Cam.shake(first ? 8 : 6, 0.25);
      if (first) feel(3, first);
      Sfx.play('hvDuskGo');
    }
    if (this.t > L.delay + 0.5) this.dead = true;
  }
  draw(ctx) {
    const L = this.L, run = clamp(this.t / 0.14, 0, 1), d = L.len * easeOut(run), up = this.went ? clamp((this.t - L.delay) / 0.08, 0, 1) * (1 - smooth(clamp((this.t - L.delay - 0.1) / 0.4, 0, 1))) : 0;
    const pts = this.pts.filter(q => q[0] <= d).concat([[d, 0]]);
    if (pts.length < 2) return;
    const S = (s, o, z = 0) => { const q = this.at(s, o); return [scrX(q[0], q[1]), scrY(q[0], q[1], z)]; };
    const Lr = PixLayer.begin(ctx), dk = lskPk('#04020a'), gl = lskPk(this.t < L.delay && Math.floor(this.t * 20) % 2 ? '#9a70ff' : '#3a1a86');
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = S(pts[i][0], pts[i][1]), b = S(pts[i + 1][0], pts[i + 1][1]);
      for (const o of [-1, 1]) Lr.line(a[0] * ART_S, a[1] * ART_S + o, b[0] * ART_S, b[1] * ART_S + o, dk);
      Lr.line(a[0] * ART_S, a[1] * ART_S, b[0] * ART_S, b[1] * ART_S, gl);
    }
    if (up > 0 && window.bskShadeBand) window.bskShadeBand(Lr, pts.map(q => S(q[0], q[1], 4 + 46 * up)), pts.map(q => S(q[0], q[1], 0)), G.time * 14, this.seed, up);
    Lr.end();
  }
}

// ---------------------------------------------------------------- Black Star
// In his palm (the user, 2026-12-08: it should come from his hand): a black star with a violet rim, growing, three arms
// of the shadow blade's fire wound round it and turning faster and faster, grit and dark motes spiralling into it from
// all round. Then he carries it down in the slam, and where his arm hits the floor it bursts: black fire bursting up
// and rolling outward, a ring of the shadow blade's fire, cuts thrown out every way and the floor broken. (cx, cy: where it is. Its y, for the drawing order, puts it in front of him unless his hand is on
// the far side of him)
class BlackStar {
  constructor(p, x, y, a) { Object.assign(this, { p, a, cx: x, cy: y, x, y: y + (y >= p.y ? 30 : -4), z: 0, t: 0, dead: false, team: 'none', motes: [], boom: -1, seed: rand(9) }); JobFX.add('pool', { x, y, r: 40, life: a.active + 0.4, seed: rand(9) }); }
  get k() { const T = atkTimes(this.a), p = this.p; return p.atk === GN3S ? 1 : clamp((p.t - T.h) / (T.act - T.h), 0, 1); }
  burst() {
    const x = this.cx, y = this.cy, r = this.a.star.r;
    this.boom = 0;
    if (!G.projectiles.includes(this)) G.projectiles.push(this);
    G.projectiles.push(new HowlRing(x, y, 'gloam', r, 0.42));
    G.projectiles.push(new HowlRing(x, y, 'gloam', r * 0.6, 0.3));
    for (let i = 0; i < 10; i++) { const q = i / 10 * TAU + rand(-0.2, 0.2), d = rand(40, r * 0.7); bskBurnCut(x + Math.cos(q) * d, y + Math.sin(q) * d, rand(20, 60), Math.atan2(Math.sin(q) * TILT, Math.cos(q)), rand(50, 80), { w: 4, life: 0.32, hot: 1.3 }); }
    shadeBurst(x, y, 8, 50, 20);
    FX.ring(x, y, 20, r, '#7a5cff', 0.4, 10);
    FX.crack(x, y, r * 0.7);
    FX.dust(x, y, 18, null, { speed: 340, size: 10, up: 140, life: 0.8 });
    FX.bitBurst(x, y, 40, 22, { speed: 460, up: 380, life: 0.7, cols: ['#f0e6ff', '#9a70ff', '#3a1a86', '#7a6c62'] });
    // the flames: tall tongues of black fire bursting up where it hit, then a wave of them rolling out to the edge
    for (let i = 0; i < 14; i++) { const q = rand(TAU), d = rand(0, r * 0.35); JobFX.fire(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.6, rand(84, 124), rand(12, 15), rand(0.45, 0.7)); }
    JobFX.add('emit', { life: 0.4, acc: 0, tick: (q, dt) => {
      q.acc += dt;
      while (q.acc >= 1 / 30) {
        q.acc -= 1 / 30;
        const rr = 30 + (r - 30) * Math.min(1, q.t / 0.32);
        for (let i = 0; i < 2; i++) { const qa = rand(TAU), d = rr + rand(-12, 6); JobFX.fire(x + Math.cos(qa) * d, y + Math.sin(qa) * d, rand(50, 76) * (1 - q.t), rand(9, 12), rand(0.35, 0.5)); }
      }
    } });
  }
  update(dt) {
    this.t += dt;
    if (this.boom >= 0) { if ((this.boom += dt) > 0.22) this.dead = true; return; }
    const p = this.p;
    // let go of before the burst (he was hit): it fades out
    if (p.state !== 'attack' || (p.atk !== this.a && p.atk !== GN3S) || p.dead) { this.gone = (this.gone || 0) + dt; if (this.gone > 0.25) this.dead = true; return; }
    // in the slam: carried with his hand, thrown higher as he hops and then swung down to the floor in front of him
    if (p.atk === GN3S) {
      // (the fist: raised a little higher as he hops, then brought down in one arc, gathering speed as it falls, as
      // the pose swings his arm: G to A in the air, then S from just before the hit)
      const T = atkTimes(GN3S), up = smooth(clamp(p.t / (T.air - 0.07), 0, 1)), u = clamp((p.t - (T.air - 0.07)) / 0.11, 0, 1), c = Math.cos(p.atkAng), n = Math.sin(p.atkAng), d = lerp(40, this.a.slam.ahead, smooth(u));
      this.cx = p.x + c * d; this.cy = p.y + n * d; this.y = this.cy + (this.cy >= p.y ? 30 : -4);
      this.Z = lerp(62 + 10 * up, 4, u * u) + (p.z || 0) * (1 - u);
      (this.trail = this.trail || []).push({ x: this.cx, y: this.cy, z: this.Z });
      if (this.trail.length > 5) this.trail.shift();
      return;
    }
    // motes and grit drawn in from all round, more as it grows
    const k = this.k, S = this.a.star;
    if (!this.clenched) for (let i = 0; i < 1 + Math.floor(k * 3); i++) this.motes.push({ a: rand(TAU), r: rand(S.pull * 0.6, S.pull), z: rand(0, 70), grit: Math.random() < 0.35, px: null, py: null });
    for (const m of this.motes) { m.r -= (120 + 520 * k) * dt * (1 + 60 / Math.max(20, m.r)); m.a += (1.6 + 3 * k) * dt * 120 / Math.max(40, m.r); m.z += (46 - m.z) * dt * 3; }
    this.motes = this.motes.filter(m => m.r > 10);
    if (Math.random() < 0.3 + k * 0.5) FX.dust(this.cx + rand(-S.pull, S.pull) * 0.6, this.cy + rand(-S.pull, S.pull) * 0.35, 1, null, { speed: 40, size: 6, up: 20, life: 0.4 });
  }
  draw(ctx) {
    const L = PixLayer.begin(ctx), x = this.cx, y = this.cy, Z = this.Z === undefined ? 62 : this.Z, fade = 1 - clamp((this.gone || 0) / 0.25, 0, 1);
    const P = (wx, wy, z) => [scrX(wx, wy) * ART_S, scrY(wx, wy, z) * ART_S], C = P(x, y, Z), cx = Math.round(C[0]), cy = Math.round(C[1]);
    const disk = (r, col) => { for (let dy = -r; dy <= r; dy++) { const w = Math.round(Math.sqrt(r * r - dy * dy)); L.row(cx - w, cy + dy, w * 2 + 1, col); } };
    if (this.boom >= 0) {
      // the burst: a bright flash that swells and goes dark
      const b = this.boom / 0.22, r = Math.round(8 + 46 * easeOut(b));
      if (b < 0.5) disk(r, lskPk('#f0e6ff', Math.round(230 * (1 - b * 2))));
      disk(Math.round(r * 0.7), lskPk('#9a70ff', Math.round(200 * (1 - b))));
      L.end(); return;
    }
    // end: how far it has closed into his fist (all the way in the slam)
    const k = this.k, slam = this.p.atk === GN3S, end = slam ? 1 : smooth(clamp((k - this.a.star.clench) / (1 - this.a.star.clench) * 1.6, 0, 1)), grow = easeOut(clamp(k / 0.25, 0, 1)) * fade;
    // the fist's path down through the slam: a short streak of violet behind it
    if (slam && this.trail) for (let i = 1; i < this.trail.length; i++) {
      const a = P(this.trail[i - 1].x, this.trail[i - 1].y, this.trail[i - 1].z), b = P(this.trail[i].x, this.trail[i].y, this.trail[i].z);
      for (const o of [-1, 1]) L.line(a[0] + o, a[1], b[0] + o, b[1], lskPk('#3a1a86', 160));
      L.line(a[0], a[1], b[0], b[1], lskPk(i > 2 ? '#b898ff' : '#7040e0'));
    }
    // closing: a ring of violet drawn in to it
    if (end > 0 && end < 1) { const rr = 46 * (1 - end), N = 24; for (let i = 0; i < N; i++) { const q = i / N * TAU + this.t * 6; L.dot(Math.round(cx + Math.cos(q) * rr), Math.round(cy + Math.sin(q) * rr * 0.85), lskPk(i % 2 ? '#9a70ff' : '#e6dcff')); } }
    // the motes: a dark fleck with a lit head and a short tail behind it, round the star
    for (const m of this.motes) {
      const wx = x + Math.cos(m.a) * m.r, wy = y + Math.sin(m.a) * m.r, q = P(wx, wy, m.z), t2 = P(x + Math.cos(m.a - 0.12) * (m.r + 14), y + Math.sin(m.a - 0.12) * (m.r + 14), m.z);
      L.line(t2[0], t2[1], q[0], q[1], lskPk(m.grit ? '#5a4c44' : '#1c0b44'));
      L.dot(Math.round(q[0]), Math.round(q[1]), lskPk(m.grit ? '#b8a894' : m.r < 60 ? '#e6dcff' : '#7040e0'));
    }
    // the swirl (the user's sketch, 2026-12-08): broken arcs of the shadow blade's fire wheeling round it in the air,
    // facing the viewer, an outer ring of four and an inner ring of three, each curling inward along its length. They
    // turn faster as it grows and are drawn in to it at the end
    if (window.bskShadeBand && grow > 0.05) {
      const cx0 = C[0] / ART_S, cy0 = C[1] / ART_S, spin = this.t * (2.2 + 5 * k);
      for (const ring of [{ r: 44, n: 4, w: 3, sp: 1, len: 1.3 }, { r: 24, n: 3, w: 2.2, sp: -1.5, len: 1.2 }]) {
        const R = ring.r * grow * (1 - end);
        for (let arm = 0; arm < ring.n; arm++) {
          const out = [], inn = [], N = 10, q0 = spin * ring.sp + arm * TAU / ring.n;
          for (let i = 0; i <= N; i++) {
            const s = i / N, q = q0 + s * ring.len * Math.sign(ring.sp), r = R * (1 - 0.3 * s), w = (ring.w * (1 - 0.6 * s) + 0.3) * grow;
            out.push([cx0 + Math.cos(q) * (r + w), cy0 + Math.sin(q) * (r + w) * 0.85]);
            inn.push([cx0 + Math.cos(q) * Math.max(1, r - w), cy0 + Math.sin(q) * Math.max(1, r - w) * 0.85]);
          }
          window.bskShadeBand(L, out, inn, G.time * 14, this.seed + arm * 3 + ring.n, 0.6 + k);
        }
      }
    }
    // the star itself: a black heart with a violet rim; at the very end it shrinks to a hot white point
    const r = Math.max(1, Math.round((1 + 3 * grow) * (1 - end * 0.6)));
    disk(r + 3, lskPk('#3a1a86', Math.round(60 * fade)));
    disk(r + 2, lskPk('#3a1a86', Math.round(200 * fade)));
    disk(r + 1, lskPk('#7040e0', Math.round(255 * fade)));
    disk(r, lskPk(end > 0.4 ? '#e6dcff' : '#020106'));
    if (end > 0.4) disk(Math.max(1, r - 1), lskPk('#ffffff'));
    else if (Math.floor(this.t * 12) % 2) L.dot(cx - 1, cy - 1, lskPk('#b898ff'));
    L.end();
  }
}

// ---------------------------------------------------------------- Procession
// A line of pale breath walking on from the sweep: a low ragged wall of it across its front, breath curling up off it.
class PaleWalk {
  constructor(p, x, y, ang, W) { Object.assign(this, { p, x0: x, y0: y, x, y, z: 0, ang, W, t: 0, d: 30, dead: false, team: 'none', hit: new Set() }); }
  update(dt) {
    const W = this.W, p = this.p, c = Math.cos(this.ang), n = Math.sin(this.ang);
    this.t += dt;
    const d0 = this.d;
    this.d = Math.min(W.len, 30 + this.t * W.speed);
    this.x = this.x0 + c * this.d; this.y = this.y0 + n * this.d;
    for (const e of [...G.enemies]) {
      if (this.hit.has(e) || !verLive(e)) continue;
      const dx = e.x - this.x0, dy = e.y - this.y0, s = dx * c + dy * n, o = Math.abs(-dx * n + dy * c);
      if (s < d0 - (e.r || 0) - 10 || s > this.d + (e.r || 0) || o > W.w / 2 + (e.r || 0)) continue;
      this.hit.add(e);
      if (p && !p.dead && p.strike(e, p.atkP * W.mult, { id: 'MN2W', stagger: W.stagger, kb: 140, tier: 2, ang: this.ang }, false)) { feel(2, e); bskBreath(e.x, e.y, 30, 3, { life: 0.5 }); }
    }
    if (Math.random() < 0.7) { const o = rand(-W.w / 2, W.w / 2); bskBreath(this.x - n * o, this.y + c * o, rand(6, 30), 1, { life: 0.5, dr: rand(14, 26) }); }
    if (this.d >= W.len) this.dead = true;
  }
  draw(ctx) {
    const W = this.W, c = Math.cos(this.ang), n = Math.sin(this.ang), k = this.d / W.len, N = 16, L = PixLayer.begin(ctx);
    const P = (s, o, z) => [scrX(this.x0 + c * s - n * o, 0) * ART_S, scrY(0, this.y0 + n * s + c * o, z) * ART_S];
    // a shallow arc, bowed forward in the middle, two tones and gaps in it
    for (let i = 0; i < N; i++) {
      if (i % 5 === 4) continue;
      const o0 = (i / N - 0.5) * W.w, o1 = ((i + 1) / N - 0.5) * W.w, b0 = 16 * (1 - (2 * i / N - 1) ** 2), b1 = 16 * (1 - (2 * (i + 1) / N - 1) ** 2);
      const a = P(this.d + b0, o0, 34), b = P(this.d + b1, o1, 34), a2 = P(this.d + b0 - 6, o0, 2), b2 = P(this.d + b1 - 6, o1, 2);
      L.poly([a, b, b2, a2], lskPk('#6e6888', Math.round(170 * (1 - k * 0.6))));
      L.line(a[0], a[1], b[0], b[1], lskPk(k < 0.6 ? '#f6f2ff' : '#c8c0dc'));
    }
    L.end();
  }
}

// ---------------------------------------------------------------- Last Rites
// One ring of pale breath: it opens out from him to its size, then hits everything inside it once. The last one also
// uses up the grave threads on what it hits.
class RiteRing {
  constructor(p, x, y, r, delay, a, last) { Object.assign(this, { p, x, y, z: 0, r, a, last, t: -delay, dead: false, team: 'none', went: false, open: false }); }
  update(dt) {
    this.t += dt;
    const p = this.p, a = this.a;
    if (!this.open && this.t >= 0) {
      this.open = true;
      G.projectiles.push(new HowlRing(this.x, this.y, 'mourn', this.r, 0.42));
      for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; bskDrift(this.x, this.y, 20, this.x + Math.cos(q) * this.r, this.y + Math.sin(q) * this.r, 30, { life: 0.4, len: 0.4 }); }
      Sfx.play('hvToll', this.r / 120);
    }
    if (!this.went && this.t >= 0.16) {
      this.went = true;
      const shape = Shape.circle(this.x, this.y, this.r);
      let first = null;
      for (const e of [...G.enemies]) {
        if (!verLive(e) || !Shape.hits(shape, e)) continue;
        let m = a.mult;
        const th = this.last && JOB.threads.get(e);
        if (th) m += a.rites.thread * (th.n || 1);
        if (p && !p.dead && p.strike(e, p.atkP * m, { ...a, ang: angTo(this, e) }, false)) { first = first || e; bskBreath(e.x, e.y, 30, 3, { life: 0.5 }); }
        // (after the hit: a hit of his ties a new thread on)
        if (th) { JOB.threads.delete(e); FX.burst(e.x, e.y, 8, '#d6c8f0', { z: (e.r || 24) * 1.4, speed: 200 }); }
      }
      if (p) p.strikeRoom(shape, a);
      if (first && this.last) { p.landFinisher(a); p.bondFinisher(first, shape, p.atkP * a.mult, a); }
      feel(this.last ? 4 : 3, first);
      Cam.shake(this.last ? 9 : 5, 0.2);
    }
    if (this.t > 0.5) this.dead = true;
  }
  draw() {}
}

// ---------------------------------------------------------------- the pick, on the Path tab of the Throne
// Three rows, one for each string: its old heavy attack and its new one. A new one is locked until its level.
function drawHeavyPick(x, y, w) {
  const s = G.save, j = jobOf(s);
  if (!j || !HEAVY[j]) return;
  s.heavy = s.heavy || {};
  slab(x - 10, y - 28, w + 20, 290);
  txt('HEAVY ATTACKS', x, y - 8, 12, '#ffe08a', 'left', 800, 2);
  txt('One for each string.', x, y + 8, 10, '#c4d8f8', 'left');
  txt('Free to change.', x, y + 22, 10, '#c4d8f8', 'left');
  let yy = y + 34;
  const old = j === 'gloam' ? GLOAM.smashes : MOURN.smashes, size = t => (txtWidth(t, 10) > w - 14 ? 9 : 10);
  for (const n of [1, 2, 3]) {
    const N = HEAVY[j][n], O = old[n], open = s.level >= N.lvl, on = !!s.heavy[n] && open;
    txt(STRINGS[n], x, yy + 10, 11, '#8fb4e8', 'left', 800, 1);
    yy += 16;
    if (btn(x, yy, w, 26, O.name, { size: size(O.name), gap: 0, active: !on }) && on) { s.heavy[n] = 0; writeSave(); Sfx.play('ui'); }
    tipFor(x, yy, w, 26, () => [[O.name, 'title'], ['The heavy attack this string had first.']]);
    // (a gold mark beside the one in use)
    box(x - 7, yy + (on ? 39 : 9), 4, 8, '#ffe08a');
    yy += 30;
    const lab = open ? N.name : `OPENS AT LEVEL ${N.lvl}`;
    if (btn(x, yy, w, 26, lab, { size: size(lab), gap: 0, active: on, disabled: !open }) && open && !on) { s.heavy[n] = 1; writeSave(); Sfx.play('ui'); }
    tipFor(x, yy, w, 26, () => { const [line, ...rows] = HEAVY_SAY[N.id](N); return [[open ? N.name : '???', 'title'], ...(open ? [[line], ...rows.map(([k, v]) => [`${k[0] + k.slice(1).toLowerCase()}: ${v}`, 'num'])] : [[`Opens at level ${N.lvl}.`]])]; });
    yy += 36;
  }
}

// ---------------------------------------------------------------- sounds
(() => {
  const { tone, noise, swish, ring, burst, thump } = Sfx.kit;
  Sfx.add({
    // Night Lance: a fast hiss out and a short ring
    hvLance() { swish({ dur: 0.14, f0: 600, fp: 4200, f1: 1600, q: 2, vol: 0.45 }); ring({ t: 0.03, f: 990, dur: 0.4, vol: 0.04, parts: [1, 2.4] }); },
    // Dusk Cleave: the chop and the floor cracking; then the line bursting up, a low rush
    hvCleave() { thump({ f0: 130, f1: 50, dur: 0.25, vol: 0.4 }); burst({ dur: 0.12, f: 900, q: 2, vol: 0.2 }); },
    hvDuskGo() { burst({ dur: 0.4, f: 300, f1: 1400, type: 'bandpass', vol: 0.4 }); thump({ f0: 90, f1: 40, dur: 0.4, vol: 0.45 }); },
    // Black Star: a low drone that rises the whole time his hand is out; then the collapse and the burst
    hvStarOpen() { tone(55, 110, 1.3, 'sawtooth', 0.05); noise(1.3, 200, 1600, 0.08, 1.4, 'bandpass'); tone(110, 220, 1.3, 'sine', 0.06); },
    hvStarClench() { tone(220, 880, 0.18, 'sine', 0.05); noise(0.18, 1600, 300, 0.07, 1.4, 'bandpass'); burst({ t: 0.18, dur: 0.04, f: 1200, q: 3, vol: 0.2 }); },
    hvStarHop() { swish({ dur: 0.22, f0: 300, fp: 1600, f1: 500, q: 1.4, vol: 0.4 }); },
    hvStarBoom() {
      tone(880, 220, 0.08, 'sine', 0.08);
      thump({ t: 0.04, f0: 140, f1: 28, dur: 0.9, vol: 0.85 }); burst({ t: 0.04, dur: 0.5, f: 2000, f1: 100, type: 'lowpass', vol: 0.6 });
      ring({ t: 0.06, f: 98, dur: 1.1, vol: 0.06, parts: [1, 1.5, 2.2] });
    },
    // Grave Snare: the scythe in the floor and a cold breath
    hvSnare() { thump({ f0: 110, f1: 45, dur: 0.25, vol: 0.4 }); noise(0.4, 500, 1800, 0.06, 1, 'bandpass'); },
    hvProcession() { swish({ dur: 0.3, f0: 400, fp: 2200, f1: 600, q: 1.2, vol: 0.4 }); noise(0.6, 300, 1200, 0.05, 1, 'bandpass'); },
    // Last Rites: a low bell for each ring, deeper as they go out
    hvRites() { noise(0.3, 600, 300, 0.05, 1, 'lowpass'); },
    hvToll(k = 1) { ring({ f: 330 / k, dur: 1.2, vol: 0.07, parts: [1, 2.76, 5.4] }); thump({ f0: 90, f1: 40, dur: 0.3, vol: 0.3 }); },
  });
})();
