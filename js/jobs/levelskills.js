'use strict';
// Plan 17 step 9, first part: what Mirror Veil and Dread Howl do in a fight and how each path draws them (numbers and
// words: data/levelskills.js; their versions' numbers: VER in data/talents.js). Loaded after jobs/bossskills.js, so its
// hooks wrap the ones there.
//   Mirror Veil  he stands ready behind a veil: the base hunter's is a pane of blue glass, the Gloamblade's a curtain
//                of black fire (drawn as his shadow blade is), the Mourncaller's a pale shroud. The first hit on him
//                breaks it and does nothing, and he answers with a cut toward whatever struck him; a boss's hit
//                answered this way is a counter. A: Long Veil, longer and stops two. B: Veil Break, what struck him
//                is slowed
//   Dread Howl   he hunches, then throws his head back and howls: a ring runs out (blue light; black fire; pale
//                breath). Small enemies reel, stunned; bosses and large enemies carry a mark the shadows hit harder.
//                A: Call Out, every shadow attacks at once. B: Terror, the stunned run, and burst if they die

const VEIL_ST = { id: 'VEIL', wind: VEIL.stance, active: 0.02, rec: 0.12, moveK: VEIL.moveK, stance: true };
const VEIL_CUT = { id: 'VEILCUT', wind: 0.05, hold: 0.03, active: 0.08, rec: 0.28, span: 2.1, range: 175, mult: VEIL.mult, stagger: VEIL.stagger, kb: 280, tier: 3, step: 46, counter: true, moveK: 0.2 };
const HOWL_A = { id: 'HOWL', wind: HOWL.wind, active: HOWL.active, rec: HOWL.rec, moveK: HOWL.moveK };
const TERROR_A = { id: 'TERROR', kb: 180, stagger: 6, tier: 2 };
// each look's colours: dark, deep, edge, light
const LSK = {
  base: ['#0b1036', '#2257e8', '#43c8ff', '#f0ffff'],
  gloam: ['#020106', '#0d0520', '#3a1a86', '#9a70ff'],
  mourn: ['#1c1a2a', '#6e6888', '#c8c0dc', '#f6f2ff'],
};
const lskJob = () => (typeof JOB !== 'undefined' ? JOB.on : null);
const lskCols = () => LSK[lskJob()] || LSK.base;
const lskPk = (hex, a = 255) => { const n = parseInt(hex.slice(1), 16); return packRGB(n >> 16, (n >> 8) & 255, n & 255, a); };

// ---------------------------------------------------------------- poses
{
  const SK = job => {
    const mourn = job === 'mourn', gloam = job === 'gloam';
    // the veil: the base hunter holds the blade flat across in front of him; the Gloamblade throws the shadow hand out
    // with the sword low behind; the Mourncaller stands the scythe upright before him
    const veil = mourn ? pz({ crouch: 9, leanF: 0.05, twist: 0.1, hR: { f: 14, s: 8, u: 58 }, hL: { f: 16, s: -6, u: 84 }, bYaw: 0.05, bPitch: 1.35, k: 2.2, st: stn(10.5, 0, 1, 0, [8, -5], [-8, 5]) })
      : gloam ? pz({ crouch: 9, leanF: 0.12, twist: -0.4, hR: { f: -4, s: 17, u: 50 }, hL: { f: 30, s: -4, u: 72 }, bYaw: 2.6, bPitch: -0.45, k: 2.2, st: stn(10.5, -1, 2, 0, [9, -5], [-8, 5]) })
      : pz({ crouch: 10, leanF: 0.08, twist: 0.2, hR: { f: 16, s: 10, u: 70 }, hL: { f: 15, s: -8, u: 66 }, bYaw: -1.45, bPitch: 0.2, k: 2.2, st: stn(10, 0, 2, 0, [9, -5], [-8, 5]) });
    // the howl: hunched with his arms in, then up and back, arms flung wide and his head thrown back
    const hG = pz({ crouch: 16, leanF: 0.48, twist: 0, hR: { f: 6, s: 12, u: 44 }, hL: { f: 8, s: -11, u: 46 }, bYaw: mourn ? 0.3 : 2.7, bPitch: mourn ? 1.1 : -0.5, k: 2.4, st: stn(7.5, 1, 7, 4, [9, -5], [-8, 5]) });
    const hS = pz({ crouch: 3, leanF: -0.32, twist: 0, hR: { f: 2, s: 26, u: mourn ? 92 : 74 }, hL: { f: 2, s: -26, u: gloam ? 100 : 78 }, bYaw: mourn ? 0.4 : 1.7, bPitch: mourn ? 1.4 : 0.5, k: 2.8, st: stn(12.5, -2, -6, -6, [10, -6], [-9, 6]) });
    return {
      VEIL: { G: veil, S: veil, F: veil },
      VEILCUT: mourn ? AP.REAP : AP.RIPOSTE,
      HOWL: { G: hG, S: hS, F: mod(hS, { crouch: 5, leanF: -0.24 }), holdF: true },
    };
  };
  // the answering cut: a wide rising sweep, blue for the base hunter, the Gloamblade's of black fire (drawn as his
  // shadow blade, jobs/bossskills.js), the Mourncaller's pale
  const cut = job => ({ a0: -2.2, a1: 2.0, tilt: 0.1, w: 46, r: 150, big: true, life: 0.28, cols: LSK[job] || LSK.base, shade: job === 'gloam' || undefined });
  const put = job => { Object.assign(AP, SK(job)); SLASHES.VEILCUT = cut(job); };
  put(null);
  const use0 = jobUse;
  jobUse = function (job) { use0(job); put(job); };
}

// ---------------------------------------------------------------- in a fight
{
  const P0 = Player.prototype;
  const use0 = P0.useSkill, hit0 = P0.doHit, take0 = P0.takeHit, up0 = P0.update;

  P0.useSkill = function (slot, moving) {
    const id = G.save.loadout[slot];
    if (id !== 'veil' && id !== 'howl') return use0.call(this, slot, moving);
    if (this.skSh) this.unsheathe();
    if (!verPay(this, id)) return;
    const m = mutOf(id);
    if (id === 'veil') {
      const time = m === 'A' ? VER.veilLong.time : VEIL.stance;
      this.veil = { end: G.simTime + time, left: m === 'A' ? VER.veilLong.answers : 1, m, resume: false };
      this.startAttack({ ...VEIL_ST, wind: time }, 'skill', moving);
      G.projectiles.push(new VeilFx(this, this.veil));
      Sfx.play('veilUp');
    } else {
      this.startAttack(HOWL_A, 'skill', moving);
      Sfx.play('howlDraw');
    }
  };

  P0.doHit = function (a) {
    if (a.stance) { if (this.veil && !this.veil.resume) this.veil.gone = true; return; }   // (held to the end, nothing came)
    if (a === HOWL_A) { this.howl(); return; }
    hit0.call(this, a);
    if (a === VEIL_CUT) this.veilCutFx();
  };

  // the veil stops a hit: nothing gets through, and he answers it
  P0.takeHit = function (dmg, src, opts = {}) {
    const V = this.veil;
    if (V && !V.gone && !this.dead && dmg > 0 && !opts.hazard && !opts.mech && !opts.grab && this.state === 'attack' && this.atk) {
      if (this.atk === VEIL_CUT) return 'dodge';
      if (this.atk.stance && V.left > 0) { this.veilAnswer(src); return 'dodge'; }
    }
    return take0.call(this, dmg, src, opts);
  };

  P0.veilAnswer = function (src) {
    const V = this.veil, who = src && (src.owner && src.owner.hp !== undefined ? src.owner : src), boss = !!(who && (who === G.boss || who.isBoss));
    V.left--; V.resume = V.left > 0 && V.end - G.simTime > 0.2; V.hits = (V.hits || 0) + 1;
    const ang = who && who.x !== undefined && dist(this, who) > 1 ? angTo(this, who) : this.aim;
    this.aim = ang;
    this.startAttack(VEIL_CUT, 'skill', false);
    this.atkAng = ang;
    // a boss's hit answered is a counter (boss/parts.js lateCounter reads these)
    if (boss && G.boss) { this.ctrAt = G.simTime; this.ctrOf = G.boss; }
    this.iframes = Math.max(this.iframes || 0, 0.4);
    G.slowT = Math.max(G.slowT || 0, 0.25);
    this.gainAuth(AUTH.counter);
    if (V.m === 'B' && who && who.hp !== undefined && !who.dead && who.team !== 'ally') {
      who.webT = G.simTime + VER.veilBreak.time; who.webK = 1 - (boss ? VER.veilBreak.boss : VER.veilBreak.slow);
      FX.text(who.x, who.y, 'SLOWED', '#c8d8ff', 12, (who.r || 30) * 2 + 40);
    }
    V.broke = G.simTime;
    FX.text(this.x, this.y, 'STOPPED', lskCols()[3], 15, 130);
    Sfx.play('veilStop');
    this.veilShatter(ang);
  };

  // the veil breaking where the hit struck it
  P0.veilShatter = function (ang) {
    const job = lskJob(), C = lskCols(), c = Math.cos(ang), n = Math.sin(ang), x = this.x + c * 30, y = this.y + n * 30;
    FX.ring(x, y, 8, 70, C[3], 0.25, 4);
    if (job === 'gloam') {
      shadeBurst(x, y, 12, 50, 14);
      for (let i = 0; i < 4; i++) { const q = ang + rand(-1.2, 1.2); bskBurnCut(x, y, rand(30, 70), Math.atan2(Math.sin(q) * TILT, Math.cos(q)) + Math.PI / 2, rand(50, 80), { w: 3, life: 0.26 }); }
    } else if (job === 'mourn') {
      bskBreath(x, y, 46, 8, { life: 0.5 });
      for (let i = 0; i < 5; i++) bskDrift(x, y, 40 + rand(-10, 20), x + c * rand(60, 120) + rand(-40, 40), y + n * rand(60, 120) + rand(-30, 30), 50 + rand(0, 30), { life: rand(0.4, 0.6) });
    } else {
      // shards of glass
      for (let i = 0; i < 14; i++) { const q = ang + rand(-1.6, 1.6), v = rand(120, 320); FX.bit(x, y, { z: rand(16, 76), vx: Math.cos(q) * v, vy: Math.sin(q) * v, vz: rand(-40, 160), grav: 420, drag: 1.5, life: rand(0.35, 0.7), n: Math.random() < 0.4 ? 2 : 1, cols: ['#ffffff', '#bfefff', '#43c8ff'] }); }
      for (let i = 0; i < 3; i++) FX.cut(x, y, rand(30, 70), rand(-1.4, 1.4) + Math.PI / 2, rand(30, 60), 2, { c: '#bfefff', dark: '#163a7a', life: 0.2 });
    }
  };

  // the answering cut, in the path's own matter
  P0.veilCutFx = function () {
    const job = lskJob(), ang = this.atkAng, c = Math.cos(ang), n = Math.sin(ang);
    if (job === 'gloam') {
      for (let i = 0; i < 3; i++) { const d = 60 + i * 40, q = ang + (i - 1) * 0.5; bskBurnCut(this.x + Math.cos(q) * d, this.y + Math.sin(q) * d, 40 + i * 8, Math.atan2(n * TILT, c) + (i - 1) * 0.6, 90, { w: 5, life: 0.28 }); }
    } else if (job === 'mourn') {
      for (let i = 0; i < 4; i++) bskBreath(this.x + c * (50 + i * 30), this.y + n * (50 + i * 30), 44, 2);
      FX.cut(this.x + c * 90, this.y + n * 90, 44, Math.atan2(n * TILT, c) + Math.PI / 2, 150, 2, { c: '#f6f2ff', dark: '#4a3a6a', life: 0.5 });
    } else FX.ring(this.x + c * 80, this.y + n * 80, 10, 80, '#bfefff', 0.25, 3);
  };

  // the howl
  P0.howl = function () {
    const m = mutOf('howl'), job = lskJob(), x = this.x, y = this.y, small = [], big = [];
    for (const e of G.enemies) {
      if (!verLive(e) || dist(this, e) - (e.r || 0) > HOWL.r) continue;
      (hangSmall(e) ? small : big).push(e);
    }
    for (const e of small) {
      if (e.state !== 'air' && e.state !== 'down' && e.state !== 'getup' && e.state !== 'spawn') {
        if (e.kit && e.stop) e.stop(); else { e.move = null; if (e.rig) e.rig.paw = null; }
        e.state = 'stumble'; e.t = 0; e.react = HOWL.stun;
      }
      e.howlStun = G.simTime + HOWL.stun;
      G.projectiles.push(new HowlDaze(e, HOWL.stun));
      if (m === 'B') G.projectiles.push(new TerrorRun(this, e));
    }
    for (const e of big) {
      e.howlT = G.simTime + HOWL.mark;
      if (!G.projectiles.some(q => q instanceof HowlMark && q.e === e && !q.dead)) G.projectiles.push(new HowlMark(e));
    }
    if (m === 'A') {
      const near = q => [...q].sort((a, b) => dist(this, a) - dist(this, b))[0];
      const tg = big.find(e => e.isBoss) || near(big) || near(small);
      if (tg) for (const w of G.allies) if (!w.dead && w.command && w.team === 'ally') { w.command(tg, VER.callOut.boost); w.callOutT = G.simTime + 4; }
      if (tg) FX.text(this.x, this.y, 'ATTACK', '#c8b4ff', 14, 150);
    }
    G.projectiles.push(new HowlRing(x, y, job));
    if (job === 'mourn') { bskBreath(x, y, 70, 10, { life: 0.6 }); for (let i = 0; i < 10; i++) { const q = i / 10 * TAU; bskDrift(x, y, 60, x + Math.cos(q) * HOWL.r, y + Math.sin(q) * HOWL.r, 30, { life: 0.5, len: 0.4 }); } }
    else if (job === 'gloam') for (let i = 0; i < 18; i++) { const q = rand(TAU), v = rand(120, 260); FX.bit(x + Math.cos(q) * 20, y + Math.sin(q) * 20, { z: rand(30, 80), vx: Math.cos(q) * v, vy: Math.sin(q) * v, vz: rand(20, 120), grav: -10, drag: 2, life: rand(0.4, 0.7), cols: ['#b898ff', '#7040e0', '#1c0b44'] }); }
    else FX.ring(x, y, 10, 90, '#bfefff', 0.3, 5);
    Cam.shake(6, 0.3);
    Sfx.play('howl', m === 'A' ? 1.15 : 1);
  };

  P0.update = function (dt) {
    up0.call(this, dt);
    const V = this.veil;
    if (!V) return;
    const inIt = this.state === 'attack' && this.atk && (this.atk.stance || this.atk === VEIL_CUT);
    if (inIt) return;
    // between the cut and the stance again (Long Veil)
    if (V.resume && !V.gone && !this.dead && this.state !== 'dash' && V.end - G.simTime > 0.15) {
      V.resume = false;
      this.startAttack({ ...VEIL_ST, wind: V.end - G.simTime }, 'skill', false);
      Sfx.play('veilUp', 0.6);
      return;
    }
    V.gone = true; this.veil = null;
  };
}

// shadows hit a marked boss or large enemy harder; Call Out's ordered attacks land harder too (combat.js allyK)
{
  const k0 = allyK;
  allyK = (src, t, o) => k0(src, t, o) * (t && t.howlT > G.simTime ? 1 + HOWL.markK : 1);
}

// ---------------------------------------------------------------- Mirror Veil: the veil
// A curved veil in front of him, round the way he faces, from the floor to above his head: it reads from every side.
class VeilFx {
  constructor(p, V) { Object.assign(this, { p, V, t: 0, x: p.x, y: p.y, z: 0, dead: false, team: 'none', out: 0, job: lskJob() }); }
  update(dt) {
    const p = this.p, V = this.V;
    this.t += dt;
    this.x = p.x; this.y = p.y + Math.sin(p.atkAng || 0) * 26 + 0.5;
    const on = p.veil === V && !V.gone && !!p.atk && !!p.atk.stance;
    if (!on) this.out += dt; else this.out = 0;
    if (this.out > 0.25 || p.dead) this.dead = true;
    if (on && this.job === 'mourn' && Math.random() < dt * 10) { const q = (p.atkAng || 0) + rand(-1, 1); bskBreath(p.x + Math.cos(q) * 30, p.y + Math.sin(q) * 30, rand(30, 70), 1, { life: 0.4, dr: rand(10, 20) }); }
    if (on && this.job === 'gloam' && Math.random() < dt * 20) { const q = (p.atkAng || 0) + rand(-1.1, 1.1); FX.bit(p.x + Math.cos(q) * 30, p.y + Math.sin(q) * 30, { z: rand(60, 84), vx: 0, vy: 0, vz: rand(40, 90), grav: -20, life: rand(0.3, 0.6), cols: ['#b898ff', '#7040e0', '#1c0b44'] }); }
  }
  draw(ctx) {
    const p = this.p, V = this.V, broke = V.broke && G.simTime - V.broke < 0.1;
    if (!(p.veil === V && p.atk && p.atk.stance) && this.out <= 0) return;
    if (V.broke && this.out > 0 && G.simTime - V.broke < 0.4) return;   // (it broke: the shatter shows instead)
    // up as he takes the stance, down as it ends; it flickers when struck
    const k = smooth(clamp(this.t / 0.12, 0, 1)) * (1 - smooth(clamp(this.out / 0.25, 0, 1)));
    if (k <= 0.02 || broke) return;
    const ang = p.atkAng || 0, R = 30, N = 14, half = 1.15 * k + 0.05, tk = G.time * 14;
    const P = (q, z) => [scrX(p.x + Math.cos(q) * R, 0) * ART_S, scrY(0, p.y + Math.sin(q) * R, z) * ART_S];
    const top = [], bot = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N * 2 - 1, q = ang + u * half, h = (78 - 26 * u * u) * k;
      top.push(P(q, 4 + h + (this.job === 'mourn' ? 0 : 0))); bot.push(P(q, this.job === 'mourn' ? 4 + 5 * Math.sin(G.time * 6 + i) * k : 4));
    }
    const L = PixLayer.begin(ctx);
    if (this.job === 'gloam' && window.bskShadeBand) {
      // a curtain of black fire, the shadow blade's own (jobs/bossskills.js)
      // (black fire along its top and its hem, and a thin violet dark between, so he shows through it)
      const at = (A, B, u) => A.map((q, i) => [lerp(q[0], B[i][0], u) / ART_S, lerp(q[1], B[i][1], u) / ART_S]);
      for (let i = 0; i < N; i++) L.poly([top[i], top[i + 1], bot[i + 1], bot[i]], lskPk('#3a1a86', 72));
      for (let i = 0; i <= N; i += 2) L.line(top[i][0], top[i][1], bot[i][0], bot[i][1], lskPk('#7040e0', 120));
      window.bskShadeBand(L, at(top, bot, 0), at(top, bot, 0.3), tk, 3, 1);
      window.bskShadeBand(L, at(top, bot, 0.86), at(top, bot, 1), tk, 9, 0.5);
    } else if (this.job === 'mourn') {
      // a pale shroud: hanging folds, light and dark, its hem stirring
      for (let i = 0; i < N; i++) {
        const fold = i % 3 === 0 ? '#6e6888' : i % 3 === 1 ? '#c8c0dc' : '#a29cbc';
        L.poly([top[i], top[i + 1], bot[i + 1], bot[i]], lskPk(fold, 110));
      }
      for (let i = 0; i < N; i++) L.line(top[i][0], top[i][1], top[i + 1][0], top[i + 1][1], lskPk('#f6f2ff'));
      for (let i = 0; i < N; i += 2) L.line(bot[i][0], bot[i][1], bot[i + 1][0], bot[i + 1][1], lskPk('#c8c0dc'));
    } else {
      // a pane of blue glass: a faint fill, bright edges, ribs where its pieces meet and a glint running across
      for (let i = 0; i < N; i++) L.poly([top[i], top[i + 1], bot[i + 1], bot[i]], lskPk('#43c8ff', 64));
      for (let i = 0; i < N; i++) { L.line(top[i][0], top[i][1], top[i + 1][0], top[i + 1][1], lskPk('#f0ffff')); L.line(bot[i][0], bot[i][1], bot[i + 1][0], bot[i + 1][1], lskPk('#43c8ff')); }
      for (let i = 0; i <= N; i += 3) L.line(top[i][0], top[i][1], bot[i][0], bot[i][1], lskPk('#8adfff', 190));
      const g = Math.floor(((this.t * 1.6) % 1.4) * N);
      if (g < N) for (let j = 0; j < 2 && g + j <= N; j++) { const a = top[g + j], b = bot[g + j]; L.line(a[0], a[1], lerp(a[0], b[0], 0.6), lerp(a[1], b[1], 0.6), lskPk('#ffffff')); }
    }
    L.end();
  }
}

// ---------------------------------------------------------------- Dread Howl: the ring, the daze, the mark
// The ring running out from him: the base hunter's a band of blue light, the Gloamblade's black fire, the
// Mourncaller's a pale band with wisps
class HowlRing {
  constructor(x, y, job, r = HOWL.r, life = 0.45) { Object.assign(this, { x, y, z: 0, t: 0, life, job, R: r, dead: false, team: 'none' }); }
  update(dt) { if ((this.t += dt) > this.life) this.dead = true; this.y2 = this.y; }
  draw(ctx) {
    const k = this.t / this.life, r = this.R * easeOut(k), w = 16 * (1 - k) + 4, N = 40;
    const E = (rr, q) => [scrX(this.x + Math.cos(q) * rr, 0), scrY(0, this.y + Math.sin(q) * rr, 6)];
    const L = PixLayer.begin(ctx);
    if (this.job === 'gloam' && window.bskShadeBand) {
      // in two halves, so each is a band of the shadow blade's fire
      for (const h of [0, 1]) {
        const out = [], inn = [];
        for (let i = 0; i <= N / 2; i++) { const q = (h + i / (N / 2)) * Math.PI; out.push(E(r, q)); inn.push(E(Math.max(1, r - w * 1.6), q)); }
        window.bskShadeBand(L, out, inn, G.time * 14, h * 7, 1 - k);
      }
    } else {
      const C = this.job === 'mourn' ? ['#6e6888', '#c8c0dc', '#f6f2ff'] : ['#2257e8', '#43c8ff', '#f0ffff'];
      for (let i = 0; i < N; i++) {
        const q0 = i / N * TAU, q1 = (i + 1) / N * TAU, a = E(r, q0), b = E(r, q1), c = E(r - w, q1), d = E(r - w, q0);
        if (this.job === 'mourn' && i % 4 === 3) continue;   // (a ragged band)
        L.poly([a, b, c, d].map(q => [q[0] * ART_S, q[1] * ART_S]), lskPk(C[0], Math.round(200 * (1 - k))));
        L.line(a[0] * ART_S, a[1] * ART_S, b[0] * ART_S, b[1] * ART_S, lskPk(k < 0.5 ? C[2] : C[1]));
      }
    }
    L.end();
  }
}

// a stunned one: a few motes wheeling over its head
class HowlDaze {
  constructor(e, t) { Object.assign(this, { e, t, max: t, x: e.x, y: e.y, z: 0, dead: false, team: 'none', job: lskJob() }); }
  update(dt) { const e = this.e; this.t -= dt; this.x = e.x; this.y = e.y + 1; if (this.t <= 0 || e.dead || e.state === 'corpse') this.dead = true; }
  draw(ctx) {
    const e = this.e, C = lskCols(), L = PixLayer.begin(ctx), h = (e.r || 24) * 2.1 + 14, X = scrX(e.x, e.y) * ART_S, Y = scrY(e.x, e.y, h) * ART_S, R = Math.max(8, (e.r || 24) * 0.8 * ART_S);
    // (four little stars, each a cross with a dark edge, the front ones brighter)
    for (let i = 0; i < 4; i++) {
      const q = G.time * 4 + i * TAU / 4, x = Math.round(X + Math.cos(q) * R), y = Math.round(Y + Math.sin(q) * R * 0.4), fr = Math.sin(q) > 0;
      L.row(x - 2, y, 5, lskPk(C[0])); L.row(x - 1, y - 2, 3, lskPk(C[0])); L.row(x - 1, y + 2, 3, lskPk(C[0]));
      L.row(x - 1, y - 1, 3, lskPk(C[0])); L.row(x - 1, y + 1, 3, lskPk(C[0]));
      L.row(x - 1, y, 3, lskPk(fr ? C[3] : C[2])); L.dot(x, y - 1, lskPk(fr ? C[3] : C[2])); L.dot(x, y + 1, lskPk(fr ? C[3] : C[2]));
    }
    L.end();
  }
}

// a marked one: an open eye over it, in the path's colour, and a ring at its feet, for as long as the mark lasts
class HowlMark {
  constructor(e) { Object.assign(this, { e, x: e.x, y: e.y, z: 0, dead: false, team: 'none' }); }
  update() { const e = this.e; this.x = e.x; this.y = e.y + 1; if (!(e.howlT > G.simTime) || e.dead) this.dead = true; }
  draw(ctx) {
    const e = this.e, C = lskCols(), left = e.howlT - G.simTime;
    if (left < 1.5 && Math.floor(left * 6) % 2) return;   // (it blinks as it runs out)
    const L = PixLayer.begin(ctx), h = Math.min(260, (e.r || 40) * 2.2 + 30), X = Math.round(scrX(e.x, e.y) * ART_S), Y = Math.round(scrY(e.x, e.y, h + (e.z || 0)) * ART_S);
    const dk = lskPk(C[0]), lt = lskPk(C[2]), hot = lskPk(C[3]);
    // the eye: a lens shape with a slit
    for (let dx = -6; dx <= 6; dx++) { const t = Math.round(3 * Math.sqrt(1 - (dx / 6.5) ** 2)); L.dot(X + dx, Y - t, lt); L.dot(X + dx, Y + t, lt); if (t > 1) L.row(X + dx, Y - t + 1, 1, dk), L.row(X + dx, Y + t - 1, 1, dk); }
    L.row(X - 4, Y, 9, dk); L.row(X - 1, Y - 2, 1, hot); L.row(X - 1, Y - 1, 3, hot); L.row(X - 1, Y, 3, hot); L.row(X - 1, Y + 1, 3, hot); L.dot(X, Y + 2, hot);
    L.end();
  }
}

// Terror: a stunned one runs from him (toward the others running), and bursts if it dies before the mark is gone
class TerrorRun {
  constructor(p, e) { Object.assign(this, { p, e, x: e.x, y: e.y, z: 0, dead: false, team: 'none', end: G.simTime + VER.terror.time, flee: G.simTime + HOWL.stun }); e.terrorT = this.end; }
  update(dt) {
    const e = this.e, p = this.p;
    this.x = e.x; this.y = e.y;
    if (e.dead || e.state === 'corpse' || e.hp <= 0) { this.dead = true; if (G.simTime < this.end) this.burst(); return; }
    if (G.simTime > this.end) { this.dead = true; e.terrorT = 0; return; }
    if (G.simTime < this.flee && e.state === 'stumble' && p) {
      const others = G.projectiles.filter(q => q instanceof TerrorRun && q !== this && !q.dead && G.simTime < q.flee);
      let ax = e.x - p.x, ay = e.y - p.y; const d = Math.hypot(ax, ay) || 1; ax /= d; ay /= d;
      if (others.length) { const mx = others.reduce((s, q) => s + q.e.x, 0) / others.length, my = others.reduce((s, q) => s + q.e.y, 0) / others.length, md = Math.hypot(mx - e.x, my - e.y); if (md > 30) { ax += (mx - e.x) / md * 0.6; ay += (my - e.y) / md * 0.6; } }
      const al = Math.hypot(ax, ay) || 1;
      e.x += ax / al * VER.terror.flee * dt; e.y += ay / al * VER.terror.flee * dt;
      e.face = Math.atan2(ay, ax);
      keepInRoom(e);
      if (Math.random() < dt * 12) FX.dust(e.x, e.y, 1, Math.atan2(-ay, -ax), { speed: 50, size: 5 });
    }
  }
  burst() {
    const e = this.e, p = this.p, job = lskJob(), C = lskCols();
    if (!p || p.dead) return;
    const dmg = p.atkP * VER.terror.burst * p.skillP;
    for (const o of [...G.enemies]) if (o !== e && verLive(o) && dist(e, o) - (o.r || 0) < VER.terror.r) p.strike(o, dmg, { ...TERROR_A, ang: angTo(e, o) }, true);
    FX.ring(e.x, e.y, 10, VER.terror.r, C[2], 0.3, 5);
    if (job === 'gloam') { G.projectiles.push(new HowlRing(e.x, e.y, 'gloam', VER.terror.r, 0.3)); }
    else if (job === 'mourn') bskBreath(e.x, e.y, 30, 8, { life: 0.5 });
    else FX.bitBurst(e.x, e.y, 30, 16, { speed: 260, up: 200, cols: [C[3], C[2], C[1]] });
    Sfx.play('terrorBurst');
  }
  draw() {}
}

// ---------------------------------------------------------------- sounds
(() => {
  const { tone, noise, swish, ring, burst, thump } = Sfx.kit;
  Sfx.add({
    // Mirror Veil: glass standing up with a shimmer, then cracking as it stops the hit
    veilUp(k = 1) { ring({ f: 1568, dur: 0.6, vol: 0.05 * k, parts: [1, 2.01, 3.4] }); noise(0.3, 3000, 7000, 0.04 * k, 1.2, 'bandpass'); tone(392, 523, 0.3, 'sine', 0.04 * k); },
    veilStop() {
      burst({ dur: 0.05, f: 4200, q: 1.5, vol: 0.4 }); ring({ f: 2093, dur: 1, vol: 0.09, parts: [1, 2.4, 3.9] });
      for (let i = 0; i < 6; i++) burst({ t: 0.03 + i * 0.025, dur: 0.02, f: 3000 + Math.random() * 4000, q: 5, vol: 0.12 });
      thump({ f0: 160, f1: 60, dur: 0.18, vol: 0.3 }); swish({ t: 0.04, dur: 0.18, f0: 900, fp: 5000, f1: 1600, q: 2, vol: 0.45 });
    },
    // Dread Howl: a breath drawn in, then the howl: a low roar that rises and a rough cry over it
    howlDraw() { noise(0.25, 300, 1200, 0.08, 1.1, 'bandpass'); },
    howl(k = 1) {
      tone(70, 110, 0.7, 'sawtooth', 0.07 * k); tone(140, 220, 0.6, 'sawtooth', 0.04 * k, 0.03);
      noise(0.8, 400, 1600, 0.16 * k, 0.9, 'bandpass'); noise(0.6, 1200, 600, 0.06 * k, 1.4, 'bandpass', 0.15);
      thump({ f0: 90, f1: 34, dur: 0.6, vol: 0.5 * k }); ring({ t: 0.05, f: 220, dur: 0.9, vol: 0.03, parts: [1, 1.5, 2] });
    },
    terrorBurst() { thump({ f0: 140, f1: 40, dur: 0.3, vol: 0.45 }); burst({ dur: 0.25, f: 1200, f1: 160, type: 'lowpass', vol: 0.35 }); },
  });
})();

// ---------------------------------------------------------------- icons
Object.assign(ICONS, {
  veil: [
    '................', '.....wwwwww.....', '...ww......ww...', '..w..pppppp..w..', '.w..p......p..w.', '.w.p..w.....p.w.', 'w..p...w....p..w', 'w..p....w...p..w',
    'w..p.....w..p..w', 'w..p......w.p..w', '.w.p.......pp.w.', '.w..p......p..w.', '..w..pppppp..w..', '...ww......ww...', '.....wwwwww.....', '................',
  ],
  howl: [
    '................', '..p..........p..', '.p...pppppp...p.', 'p...p......p...p', '...p..wwww..p...', '..p..w....w..p..', '..p.w..kk..w.p..', '..p.w.kVVk.w.p..',
    '..p.w.kVVk.w.p..', '..p.w..kk..w.p..', '..p..w....w..p..', '...p..wwww..p...', 'p...p......p...p', '.p...pppppp...p.', '..p..........p..', '................',
  ],
});
