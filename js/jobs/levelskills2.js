'use strict';
// Plan 17 step 9, second part: what Skybreaker and Thousand Cuts do in a fight and how each path draws them (numbers
// and words: data/levelskills.js; their versions' numbers: VER in data/talents.js). Loaded after jobs/levelskills.js,
// so its hooks wrap the ones there, and it uses that file's colours (LSK).
//   Skybreaker     he crouches, springs high toward the cursor (steered until the top of the leap, as Gravebreaker
//                  is) and drives the blade into the floor where he lands: a ring of blue light, of the shadow blade's
//                  black fire, or of pale breath. On a boss it wears the part under the cursor down twice as fast as a
//                  heavy attack. A: Fissure, a crack runs on from the landing the way he leapt. B: Grounder, it reaches
//                  enemies off the floor and knocks the small ones flat
//   Thousand Cuts  he plants his feet and cuts too fast to follow, twelve cuts across whatever is in front of him, then
//                  one last wide cut; he is left with four pips. A: Advancing Storm, he can walk while he cuts.
//                  B: Final Verse, the last cut is harder and counts as a counter on a blue flash

const SKY_A = { id: 'SKY', wind: 0.16, hold: 0.03, air: 0.44, active: 0.08, rec: 0.4, leap: SKYB.leap, height: SKYB.height, apex: true, range: SKYB.r, mult: SKYB.mult, stagger: SKYB.stagger, kb: 420, tier: 4 };
const FISS_A = { id: 'FISSURE', stagger: 8, kb: 220, tier: 3 };
// (moveK: nearly still; Advancing Storm's own is CUTS_W)
const CUTS_A = { id: 'CUTS', wind: 0.12, hold: 0.02, active: CUTS.time, rec: 0.34, span: CUTS.span, range: CUTS.range, mult: CUTS.last, stagger: CUTS.lastStagger, kb: 260, tier: 3, hitAt: 1, moveK: 0.001, step: 30 };
const CUTS_W = { ...CUTS_A, moveK: VER.storm.moveK };
const CUT_ONE = { id: 'CUT1', stagger: CUTS.stagger, kb: 30, tier: 1 };
const isCuts = a => a === CUTS_A || a === CUTS_W;

// ---------------------------------------------------------------- poses and slashes
{
  // Skybreaker is Gravebreaker's body (crouch, blade overhead in the air, driven down); the slash is each path's
  const sky = job => ({ a0: 2.5, a1: -0.4, tilt: 1.5, w: 60, r: 140, big: true, life: 0.32, cols: LSK[job] || LSK.base, shade: job === 'gloam' || undefined });
  const cuts = job => {
    const L = job === 'gloam' ? ['GL1', 'GL2', 'GL3'] : job === 'mourn' ? ['ML1', 'ML2', 'ML3'] : ['L1', 'L2', 'L3'];
    const k = n => AP[n] || AP.L1, A = k(L[0]), B = k(L[1]), C = k(L[2]);
    return { G: A.G, S: (job ? C : AP.L5).S, F: (job ? C : AP.L5).F, flurry: [A.S, B.S, C.S, A.F, B.F, AP.L5.S, C.F, AP.L1.S], flurryT: CUTS.time / CUTS.n / 2 };
  };
  // each path's own leap (plan 17 section 8): Gloamblade, the shadow hand pushes him off the floor, reaches down at the
  // landing in the air, and lands flat beside the blade driven straight down; Mourncaller, the scythe dragged low, swung
  // up overhead in the air with its blade hanging behind him, and its hook brought down into the floor
  const G0 = AP.GRAVE;
  const SKY_POSE = {
    gloam: {
      G: mod(G0.G, { hL: { f: 14, s: -10, u: 10 }, crouch: 22, leanF: 0.46 }),
      A: mod(G0.A, { hL: { f: 24, s: -10, u: 58 } }),
      S: mod(G0.S, { hR: { f: 16, s: 8, u: 32 }, hL: { f: 30, s: -12, u: 8 }, bYaw: 0, bPitch: -1.5, crouch: 28, leanF: 0.5 }),
      F: mod(G0.F || G0.S, { hR: { f: 16, s: 8, u: 34 }, hL: { f: 30, s: -12, u: 8 }, bYaw: 0, bPitch: -1.5, crouch: 26, leanF: 0.46 }),
    },
    mourn: {
      G: mod(G0.G, { hR: { f: -14, s: 16, u: 34 }, hL: { f: -4, s: 4, u: 40 }, bYaw: 2.6, bPitch: 0.1, crouch: 20 }),
      A: mod(G0.A, { hR: { f: -2, s: 9, u: 112 }, hL: { f: 2, s: 1, u: 122 }, bYaw: 2.9, bPitch: 1.55 }),
      S: mod(G0.S, { hR: { f: 26, s: 6, u: 48 }, hL: { f: 32, s: -2, u: 54 }, bYaw: 0, bPitch: -0.75, crouch: 24, leanF: 0.52 }),
      F: mod(G0.F || G0.S, { hR: { f: 24, s: 6, u: 46 }, hL: { f: 30, s: -2, u: 52 }, bYaw: 0, bPitch: -0.8, crouch: 23, leanF: 0.48 }),
    },
  };
  const put = job => { AP.SKY = SKY_POSE[job] ? { ...AP.GRAVE, ...SKY_POSE[job] } : AP.GRAVE; AP.CUTS = cuts(job); SLASHES.SKY = sky(job); };
  put(null);
  const use0 = jobUse;
  jobUse = function (job) { use0(job); put(job); };
  // (the blade shows from every side through both)
  SHOW_BLADE = new RegExp(SHOW_BLADE.source.replace('GRAVE|', 'GRAVE|SKY|CUTS|'));
}

// ---------------------------------------------------------------- in a fight
{
  const P0 = Player.prototype;
  const use0 = P0.useSkill, hit0 = P0.doHit, up0 = P0.update;

  P0.useSkill = function (slot, moving) {
    const id = G.save.loadout[slot];
    if (id !== 'sky' && id !== 'cuts') return use0.call(this, slot, moving);
    if (this.skSh) this.unsheathe();
    if (!verPay(this, id)) return;
    if (id === 'sky') { this.startAttack(SKY_A, 'skill', moving); Sfx.play('skyCrouch'); }
    else { this.startAttack(verIs('cuts', 'A') ? CUTS_W : CUTS_A, 'skill', moving); this.cutsN = 0; this.cutsSide = 1; Sfx.play('cutsDraw'); }
  };

  P0.doHit = function (a) {
    if (a === SKY_A) { this.skySlam(); return; }
    if (isCuts(a)) { this.cutsLast(a); return; }
    hit0.call(this, a);
  };

  // ---- Skybreaker: the slam where he lands
  P0.skySlam = function () {
    const m = mutOf('sky'), job = lskJob(), C = lskCols(), x = this.x, y = this.y, P = this, b = G.boss;
    this.z = 0;
    const dmg = this.atkP * SKYB.mult * this.skillP, up = m === 'B' ? VER.grounder.up : 70;
    let first = null;
    for (const e of [...G.enemies]) {
      if (e.dead || e.hidden || e.team === 'ally' || e.state === 'corpse' || (e.z || 0) > up) continue;
      if (dist(this, e) - (e.r || 0) > SKYB.r) continue;
      if (!this.strike(e, dmg, { ...SKY_A, ang: angTo(this, e) }, true)) continue;
      first = first || e;
      // a part: worn down twice as fast as a heavy attack would (the boss's own takeHit already took a skill's share)
      if (e.isBoss && e.parts && e.partFor) chipPart(e, e.partFor(P), dmg * (PARTS.heavy * SKYB.part - PARTS.light));
      if (m === 'B' && hangSmall(e) && !e.dead) this.groundOut(e);
    }
    this.strikeRoom(Shape.circle(x, y, SKYB.r), SKY_A);
    if (m === 'A') G.projectiles.push(new Fissure(this, x, y, this.atkAng, job));
    // the slam, in the path's matter
    G.projectiles.push(new HowlRing(x, y, job, SKYB.r, 0.32));
    FX.crack(x, y, SKYB.r * 0.75);
    FX.dust(x, y, 16, null, { speed: 300, size: 10, up: 120, life: 0.8 });
    if (job === 'gloam') {
      shadeBurst(x, y, 7, 34, 12);
      for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + rand(-0.3, 0.3); bskBurnCut(x + Math.cos(q) * 50, y + Math.sin(q) * 50, 10, Math.atan2(Math.sin(q) * TILT, Math.cos(q)) + Math.PI / 2, rand(50, 80), { w: 4, life: 0.3 }); }
    } else if (job === 'mourn') {
      bskBreath(x, y, 20, 14, { life: 0.6, dr: rand(40, 70) });
      for (let i = 0; i < 8; i++) { const q = i / 8 * TAU; bskDrift(x, y, 20, x + Math.cos(q) * SKYB.r, y + Math.sin(q) * SKYB.r, 50, { life: 0.5, len: 0.4 }); }
    } else {
      FX.ring(x, y, 10, SKYB.r * 0.7, '#f0ffff', 0.3, 6);
      FX.burst(x, y, 26, C[2], { speed: 520, life: 0.6, size: 10, up: 300, grav: 700 });
    }
    FX.bitBurst(x, y, 6, 22, { speed: 400, up: 420, life: 0.7, cols: [C[3], C[2], '#7a6c62'] });
    Cam.shake(first ? 12 : 9, 0.35); Cam.punch(0.04);
    feel(4, first);
    Sfx.play('skySlam');
  };

  // Grounder: a small one is thrown flat, wherever it was (in the air too)
  P0.groundOut = function (e) {
    if (e.land) { e.vz = 0; e.land(); e.downT = VER.grounder.down; }
    else { if (e.kit && e.stop) e.stop(); else e.move = null; e.state = 'stumble'; e.t = 0; e.react = VER.grounder.down; e.z = 0; }
    FX.text(e.x, e.y, 'DOWN', '#c8d8ff', 12, (e.r || 24) * 2 + 30);
  };

  // ---- Thousand Cuts: the cuts, and the last one
  P0.cutsCut = function () {
    const a = this.atk, job = lskJob(), C = LSK[job] || LSK.base, ang = this.atkAng, side = (this.cutsSide = -this.cutsSide);
    const shape = Shape.cone(this.x, this.y, ang, CUTS.span, CUTS.range), dmg = this.atkP * CUTS.mult * this.skillP;
    let first = null;
    for (const e of [...G.enemies]) if (verLive(e) && Shape.hits(shape, e) && this.strike(e, dmg, { ...CUT_ONE, ang }, true)) first = first || e;
    this.strikeRoom(shape, CUT_ONE);
    // a cut of light across the front, each one a different way
    const a0 = side * rand(0.6, 1.1), a1 = -side * rand(0.6, 1.1);
    FX.slash({ src: this, ang, z: 34 + rand(-10, 14), r: CUTS.range * rand(0.7, 0.9), a0, a1, tilt: rand(-0.6, 0.9), w: 26, life: 0.13, sweep: 0.04, cols: C, shade: job === "gloam" || undefined });
    if (first) feel(1, first);
    Sfx.play('cutsTick', this.cutsN);
    return a;
  };

  P0.cutsLast = function (a) {
    const B = verIs('cuts', 'B'), job = lskJob(), C = LSK[job] || LSK.base;
    const flash = B && G.boss && bossBlue(G.boss);
    if (flash) { this.ctrAt = G.simTime; this.ctrOf = G.boss; }
    hit0.call(this, { ...a, mult: B ? VER.verse.mult : CUTS.last, counter: !!flash });
    FX.slash({ src: this, ang: this.atkAng, z: 38, r: CUTS.range * 1.05, a0: -2, a1: 1.8, tilt: -0.4, w: 52, big: true, life: 0.3, sweep: 0.06, cols: C, shade: job === 'gloam' || undefined });
    if (job === 'gloam') for (let i = 0; i < 3; i++) { const q = this.atkAng + (i - 1) * 0.5, d = 70 + i * 20; bskBurnCut(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, 40, Math.atan2(Math.sin(q) * TILT, Math.cos(q)) + Math.PI / 2 + (i - 1) * 0.4, 90, { w: 4, life: 0.26 }); }
    else if (job === 'mourn') for (let i = 0; i < 3; i++) bskBreath(this.x + Math.cos(this.atkAng) * (60 + i * 30), this.y + Math.sin(this.atkAng) * (60 + i * 30), 40, 2);
    // four pips, kept a while
    this.pips = Math.max(this.pips, Math.min(CUTS.pips, chainMax()));
    this.keepChain = true;
    FX.text(this.x, this.y, `${this.pips} PIPS`, C[3], 13, 120);
    Sfx.play('cutsLast', B ? 1.2 : 1);
  };

  P0.update = function (dt) {
    up0.call(this, dt);
    const a = this.atk;
    if (this.state !== 'attack' || !isCuts(a) || this.dead) return;
    const T = atkTimes(a);
    // Advancing Storm: the cuts follow the cursor as he walks
    if (a === CUTS_W && this.t >= T.air) this.atkAng = turnToward(this.atkAng, this.aim, 5 * dt);
    while (this.cutsN < CUTS.n && this.t >= T.air + this.cutsN * (CUTS.time / CUTS.n)) { this.cutsN++; this.cutsCut(); }
    // (the blade's smear is only ever the cut it is in: the poses jump between cuts, and a smear joined across them
    // would be a smudge round him)
    const f = Math.floor((this.t - T.air) / AP.CUTS.flurryT);
    if (f !== this.cutsF) { this.cutsF = f; if (this.smear) this.smear.length = 0; }
  };
}

// ---------------------------------------------------------------- Skybreaker: Fissure
// A crack running on from where he landed: a jagged line opening in the floor, lit from inside by the path's
// light (blue; the shadow blade's black fire; pale breath). It hits each enemy once as its tip passes under it.
class Fissure {
  constructor(p, x, y, ang, job) {
    Object.assign(this, { p, x0: x, y0: y, x, y, z: 0, ang, job, t: 0, dead: false, team: 'none', hit: new Set(), d: 0 });
    // the line's jags, fixed once: every 18 units a step to one side or the other
    this.pts = [];
    for (let s = 0; s <= VER.fissure.len; s += 18) this.pts.push([s, s ? rand(-9, 9) : 0]);
  }
  at(s, o) { const c = Math.cos(this.ang), n = Math.sin(this.ang); return [this.x0 + c * s - n * o, this.y0 + n * s + c * o]; }
  update(dt) {
    const F = VER.fissure, p = this.p;
    this.t += dt;
    const d0 = this.d;
    this.d = Math.min(F.len, this.t * F.speed);
    // where its tip is, for the drawing order
    const q = this.at(this.d * 0.5, 0); this.x = q[0]; this.y = q[1];
    if (this.d > d0) {
      const c = Math.cos(this.ang), n = Math.sin(this.ang);
      for (const e of [...G.enemies]) {
        if (this.hit.has(e) || !verLive(e)) continue;
        const dx = e.x - this.x0, dy = e.y - this.y0, s = dx * c + dy * n, o = Math.abs(-dx * n + dy * c);
        if (s < 0 || s > this.d + (e.r || 0) || o > F.w / 2 + (e.r || 0)) continue;
        this.hit.add(e);
        if (p && !p.dead) p.strike(e, p.atkP * F.mult * p.skillP, { ...FISS_A, ang: this.ang }, true);
      }
      // the floor breaking along it, and grit thrown up at the tip
      const t = this.at(this.d, 0);
      if (Math.floor(this.d / 60) > Math.floor(d0 / 60)) { FX.crack(t[0], t[1], 34, 1.4); Cam.shake(3, 0.1); }
      if (Math.random() < 0.8) FX.bitBurst(t[0], t[1], 2, 3, { speed: 160, up: 240, life: 0.5, cols: ['#b8a894', '#7a6c62', lskCols()[2]] });
      if (this.job === 'mourn' && Math.random() < 0.5) bskBreath(t[0], t[1], 6, 1, { life: 0.5 });
    }
    if (this.t > F.len / F.speed + 0.5) this.dead = true;
  }
  draw(ctx) {
    const F = VER.fissure, k = clamp((this.t - F.len / F.speed) / 0.5, 0, 1), C = lskCols();
    const pts = this.pts.filter(q => q[0] <= this.d).concat([[this.d, 0]]);
    if (pts.length < 2) return;
    const S = (s, o, z = 0) => { const q = this.at(s, o); return [scrX(q[0], q[1]) * ART_S, scrY(q[0], q[1], z) * ART_S]; };
    const L = PixLayer.begin(ctx), dk = lskPk('#0a0810'), w = 1 - k;
    if (this.job === 'gloam' && window.bskShadeBand) {
      // the crack, with the shadow blade's black fire standing up out of it
      const out = pts.map(q => { const a = S(q[0], q[1], 10 * w + 2); return [a[0] / ART_S, a[1] / ART_S]; }), inn = pts.map(q => { const a = S(q[0], q[1], 0); return [a[0] / ART_S, a[1] / ART_S]; });
      for (let i = 0; i + 1 < pts.length; i++) { const a = S(pts[i][0], pts[i][1]), b = S(pts[i + 1][0], pts[i + 1][1]); L.line(a[0], a[1], b[0], b[1], dk); }
      window.bskShadeBand(L, out, inn, G.time * 14, 5, w);
    } else {
      const lit = this.job === 'mourn' ? ['#6e6888', '#c8c0dc', '#f6f2ff'] : ['#2257e8', '#43c8ff', '#f0ffff'];
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = S(pts[i][0], pts[i][1]), b = S(pts[i + 1][0], pts[i + 1][1]);
        // dark lips either side, then the light in the gap, brightest near the tip while it runs
        for (const o of [-1, 1]) L.line(a[0], a[1] + o, b[0], b[1] + o, dk);
        const hot = this.d - pts[i][0] < 60 && k === 0;
        L.line(a[0], a[1], b[0], b[1], lskPk(hot ? lit[2] : k < 0.5 ? lit[1] : lit[0], Math.round(255 * w)));
        // a little side crack now and then
        if (i % 3 === 1) { const s = S(pts[i][0], pts[i][1] + (i % 2 ? 10 : -10)); L.line(a[0], a[1], s[0], s[1], dk); }
      }
    }
    L.end();
  }
}

// ---------------------------------------------------------------- sounds
(() => {
  const { tone, noise, swish, ring, burst, thump } = Sfx.kit;
  Sfx.add({
    // Skybreaker: a gathered breath and the spring; then the slam, a deep boom with stone breaking under it
    skyCrouch() { noise(0.18, 400, 1400, 0.06, 1.1, 'bandpass'); swish({ t: 0.16, dur: 0.3, f0: 400, fp: 1800, f1: 700, q: 1.5, vol: 0.35 }); },
    skySlam() {
      thump({ f0: 120, f1: 30, dur: 0.7, vol: 0.75 }); burst({ dur: 0.35, f: 1600, f1: 120, type: 'lowpass', vol: 0.5 });
      for (let i = 0; i < 5; i++) burst({ t: 0.04 + i * 0.05, dur: 0.05, f: 500 + Math.random() * 900, q: 3, vol: 0.18 });
      ring({ t: 0.02, f: 110, dur: 0.9, vol: 0.05, parts: [1, 1.5, 2.1] });
    },
    // Thousand Cuts: a quick hiss for each cut, climbing a little; the last a long ringing sweep
    cutsDraw() { ring({ f: 1760, dur: 0.3, vol: 0.04, parts: [1, 2.2] }); },
    cutsTick(n = 0) { swish({ dur: 0.06, f0: 1400 + n * 60, fp: 5200, f1: 2200, q: 3, vol: 0.22 }); burst({ dur: 0.02, f: 5200, q: 4, vol: 0.06 }); },
    cutsLast(k = 1) { swish({ dur: 0.26, f0: 700, fp: 4800, f1: 1100, q: 1.6, vol: 0.55 * k }); ring({ t: 0.04, f: 1318, dur: 0.8, vol: 0.06 * k, parts: [1, 2.01, 3.2] }); thump({ f0: 150, f1: 50, dur: 0.2, vol: 0.3 }); },
  });
})();

// ---------------------------------------------------------------- icons
Object.assign(ICONS, {
  sky: [
    '.......ww.......', '......wwww......', '.......ww.......', '.......ww.......', '.......ww.......', '.......ww.......', '.......ww.......', '.......ww.......',
    '.......ww.......', '..p....ww....p..', '...p...ww...p...', '....p..ww..p....', 'pp...p.ww.p...pp', '......pwwp......', 'pppppppppppppppp', '................',
  ],
  cuts: [
    'w.....w.....w...', '.w.....w.....w..', '..w.....w.....w.', '...w.....w.....w', 'w...w.....w.....', '.w...w.....w....', '..w...w.....w...', '...w...w.....w..',
    '....w...w.....w.', '.....w...w....p.', '......w...w..pp.', '.......w...wppp.', '........w..ppp..', '.........wppp...', '..........pp....', '................',
  ],
});
