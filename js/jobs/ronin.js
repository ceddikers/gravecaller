'use strict';
// What the Ronin General's gear and skills do in a fight, and how they look (the numbers and words are in data/ronin.js).
// Loaded after the jobs, so each hook here wraps the one the game already has (like jobs/vorn.js).
//   The Wet Brush     (Gloamblade) heavy attacks ink what they hit; light attacks on inked enemies hit harder.
//                     Its heavy attack, Standing Stroke: a long cut written on the floor, which stands up as thorns
//   The Ink Scythe    (Mourncaller) the same ink; every hit on an inked enemy hits harder. Ink Crescent: a wide sweep
//                     written on the floor as a curve, which stands up as thorns
//   The Ink Coat      when he is hit, ink bursts off the coat round him
//   The Red Seal      every fifth hit on the same enemy bursts as ink
//   Seal              a stamping thrust: the next three hits on the stamped enemy burst as ink
//   Thorn Stroke      a rush toward the cursor; the stroke it writes stands up as thorns behind him
//   Straw Hat         worn on the back, from the status window at home (the first broken coat tails give it)
// The ink is the Ronin General's own (boss/ronin-fx.js RnFx, boss/ronin-ink.js): wet black strokes that dry grey, and
// thorns that stand up out of a stroke one after another. Nothing flashes: it is written in, stands, and dries away.

const RNG_FX = {
  ink: ['#0b0a0e', '#2a2830', '#5a5660', '#f4ead6'],
  verm: ['#3a0a08', '#8c1c14', '#c42e24', '#f4ead6'],
  slash: ['#0b0a0e', '#2a2830', '#c42e24', '#f4ead6'],
};
const rnInked = e => !!e && (e.rnInkT || 0) > G.simTime;

// One piece of his ink, laid by the hunter: its own RnFx (strokes in the floor layer, thorns over the bodies), and
// whatever it does when its time comes (at: [[seconds, fn], ...]). Sorted among the bodies by y.
class RnGearInk {
  constructor(x, y, at = []) {
    Object.assign(this, { team: 'none', dead: false, t: 0, x, y, z: 0, at: at.slice().sort((a, b) => a[0] - b[0]) });
    this.fx = new RnFx(null);
  }
  update(dt) {
    this.t += dt;
    while (this.at.length && this.t >= this.at[0][0]) this.at.shift()[1](this);
    this.fx.step(dt);
    const fx = this.fx;
    if (!this.at.length && !fx.strokes.length && !fx.thorns.length && !fx.drops.length && !fx.splats.length && !fx.scraps.length && !fx.wisps.length) this.dead = true;
  }
  drawMark(ctx) { this.fx.ground(ctx); }
  draw(ctx) { this.fx.over(ctx); }
}
// points every step units from a to b, kept on the floor of the room
function rnGearLine(a, b, step = 18) {
  const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step)), pts = [];
  for (let i = 0; i <= n; i++) { const q = { x: lerp(a.x, b.x, i / n), y: lerp(a.y, b.y, i / n), r: 4 }; keepInRoom(q, 8); pts.push({ x: q.x, y: q.y, u: 0 }); }
  return pts;
}
// Everything (not his own) within w/2 of the path pts
function rnGearOnPath(pts, w) {
  return G.enemies.filter(e => !e.dead && e.team !== 'ally' && (e.z || 0) < 70 && pts.some((p, i) => i && segDist(e, pts[i - 1], p) < w / 2 + (e.r || 10)));
}

{
  const P0 = Player.prototype;
  const resetGear0 = P0.resetGear, gearDmg0 = P0.gearDmg, gearHit0 = P0.gearHit, gearReady0 = P0.gearReady, takeHit0 = P0.takeHit, tickGear0 = P0.tickGear,
    doHit0 = P0.doHit, useSkill0 = P0.useSkill, start0 = P0.startAttack;

  Object.assign(P0, {
    resetGear() {
      resetGear0.call(this);
      this.rncoatAt = 0;
    },
    gearDmg(e) {
      let k = gearDmg0.call(this, e);
      if (rnInked(e)) {
        if (wears('rnbrush') && this.kind === 'light') k *= GEAR.rnbrush.k;
        if (wears('rnscythe')) k *= GEAR.rnscythe.k;
      }
      return k;
    },
    gearHit(e, dmg, a, fin, isSkill) {
      gearHit0.call(this, e, dmg, a, fin, isSkill);
      if (a.echo || e.dead) return;
      // the brush and the scythe: a heavy attack inks what it hits
      if (fin && !isSkill) for (const id of ['rnbrush', 'rnscythe']) if (wears(id)) this.rnInk(e, GEAR[id].time);
      // Seal: the thrust stamps the first enemy it hits; the next hits on it burst
      // (its versions: Wide Seal stamps all round the first, Held Seal waits for a heavy attack: rnSealVer below)
      if (a === RNSEAL || a.rnSeal) { if (this.rnSealing) { this.rnSealing = false; if (a.rnSeal) this.rnSealVer(e, a.rnSeal); else this.rnStamp(e); } }
      else if (e.rnSeal && e.rnSeal.n > 0 && G.simTime < e.rnSeal.until) {
        // (a heavy attack only: a skill's cut that counts as a finisher, as Thorn Stroke's rush does, is not one)
        if (e.rnSeal.held) { if (fin && !isSkill && this.kind === 'smash') this.rnHeldBurst(e); }
        else {
          e.rnSeal.n--;
          this.rnBurst(e, this.atkP * RNSEAL.burst * (this.skillP || 1), 1);
        }
      }
      // The Red Seal: every fifth hit on the same enemy
      if (wears('rnseal')) {
        e.rnCount = (e.rnCount || 0) + 1;
        if (e.rnCount % GEAR.rnseal.every === 0) this.rnBurst(e, this.atkP * GEAR.rnseal.k, 0.8);
      }
    },
    gearReady(id) {
      if (id === 'rncoat') return clamp(1 - ((this.rncoatAt || 0) - G.simTime) / GEAR.rncoat.cd, 0, 1);
      return gearReady0.call(this, id);
    },
    // The Ink Coat: a blow that hurt him throws ink off the coat all round
    takeHit(dmg, src, opts = {}) {
      const was = this.hp, r = takeHit0.call(this, dmg, src, opts);
      if (this.hp < was && !this.dead && !opts.hazard && wears('rncoat') && G.simTime >= (this.rncoatAt || 0)) this.rnCoatBurst();
      return r;
    },
    rnCoatBurst() {
      const C = GEAR.rncoat, x = this.x, y = this.y;
      this.rncoatAt = G.simTime + C.cd;
      const ink = new RnGearInk(x, y);
      ink.fx.splash({ x, y, u: 30 }, 26, 0, Math.PI, 1.3);
      ink.fx.wisp({ x, y, u: 30 }, 5);
      G.projectiles.push(ink);
      FX.ring(x, y, 10, C.r, RNG_FX.verm[2], 0.32, 5);
      FX.bitBurst(x, y, 30, 18, { speed: 300, up: 220, life: 0.7, cols: RNG_FX.ink });
      for (const e of [...G.enemies]) if (!e.dead && e.team !== 'ally' && (e.z || 0) < 70 && dist(this, e) < C.r + (e.r || 10)) this.strike(e, this.atkP * C.k, { id: 'RNCOAT', kb: 140, stagger: C.stagger, tier: 2, echo: true }, true);
      Sfx.play('rnSplash');
    },
    // wet ink on e for time seconds (it drips: tickGear)
    rnInk(e, time) {
      const fresh = !rnInked(e);
      e.rnInkT = Math.max(e.rnInkT || 0, G.simTime + time);
      if (fresh) { FX.bitBurst(e.x, e.y, e.isBoss ? 70 : 28, 8, { speed: 120, up: 90, life: 0.6, cols: RNG_FX.ink }); Sfx.play('rnDrip'); }
    },
    // a burst of ink on e: dmg more, as damage over time does it (it can't wear parts or be parried)
    rnBurst(e, dmg, size = 1) {
      if (!bleedHit(e, dmg)) return;
      const z = e.isBoss ? 70 : (e.z || 0) + 26 * (e.def ? e.def.s || 1 : 1);
      FX.text(e.x, e.y, Math.round(dmg), RNG_FX.verm[2], 16, (e.r || 10) * 1.8 + 50);
      FX.bitBurst(e.x, e.y, z, Math.round(12 * size), { speed: 260, up: 220, life: 0.7, cols: [RNG_FX.ink[0], RNG_FX.ink[1], RNG_FX.verm[2], RNG_FX.ink[3]] });
      const ink = new RnGearInk(e.x, e.y + 1);
      ink.fx.splash({ x: e.x, y: e.y, u: z }, Math.round(10 * size), 0, Math.PI, 0.9);
      G.projectiles.push(ink);
      Sfx.play('rnFlick');
    },
    // Seal: a vermilion seal over e, with the bursts it has left
    rnStamp(e, n = RNSEAL.marks, life = RNSEAL.life, held = false, quiet = false) {
      const old = G.projectiles.find(q => q instanceof RnStampMark && q.e === e && !q.dead);
      if (old) old.dead = true;
      e.rnSeal = { n, until: G.simTime + life, held };
      G.projectiles.push(new RnStampMark(e));
      FX.bitBurst(e.x, e.y, e.isBoss ? 90 : 40, 10, { speed: 140, up: 120, life: 0.6, cols: RNG_FX.verm });
      if (!quiet) Sfx.play('rnSeal');
    },
    // inked enemies drip
    tickGear(dt) {
      tickGear0.call(this, dt);
      for (const e of G.enemies) if (rnInked(e) && !e.dead && Math.random() < dt * 5) {
        const z = e.isBoss ? rand(40, 90) : (e.z || 0) + rand(10, 30) * (e.def ? e.def.s || 1 : 1);
        FX.bit(e.x + rand(-1, 1) * (e.r || 10) * 0.6, e.y + rand(-4, 4), { z, vx: 0, vy: 0, vz: -20, grav: 500, life: 0.5, cols: [RNG_FX.ink[0], RNG_FX.ink[1]] });
      }
    },

    startAttack(a, kind, moving) {
      start0.call(this, a, kind, moving);
      if (a === RNSEAL || a.rnSeal) this.rnSealing = true;
      if (a === RNTHORN || a.rnThorn) { this.rnFrom = { x: this.x, y: this.y }; FX.bitBurst(this.x, this.y, 6, 8, { speed: 140, up: 60, life: 0.4, cols: RNG_FX.ink }); Sfx.play('rnSink'); }
    },
    doHit(a) {
      if (a.rnThorn === 'back') { this.rnBackLine(); return; }   // (Step Back cuts nothing itself)
      doHit0.call(this, a);
      if (a === RNSEAL || a.rnSeal) this.rnSealing = false;
      if (a.rnInk) this.rnStroke(a);
      if (a === RNTHORN || a.rnThorn) this.rnThornLine(a);
    },
    useSkill(slot, moving) {
      const id = G.save.loadout[slot];
      if (id !== 'rnseal' && id !== 'rnthorn') { useSkill0.call(this, slot, moving); return; }
      const S = SKILLS[id];
      if (!S || !ownsSkill(G.save, id) || this.cd[id] > 0) return;
      if (this.mp < this.gearSkill(S.cost) && !this.sunReady()) { Sfx.play('deny'); return; }
      this.mp -= this.gearSkill(S.cost);
      if (G.run) (G.run.skillN = G.run.skillN || {})[id] = (G.run.skillN[id] || 0) + 1;
      this.cd[id] = S.cd * (1 - (typeof aspectOf === 'function' ? aspectOf('cd') : 0));
      this.bondSkill();
      this.gest = null; this.brakeT = 0; this.skidT = 0;
      // (a version, if its socket is learned and one is picked: RN_VERS below)
      const v = RN_VERS[id][mutOf(id)];
      if (id === 'rnseal') { this.startAttack(v || RNSEAL, 'skill', moving); Sfx.play('rnBrush'); }
      else { this.startAttack(v || RNTHORN, 'skill', true); Sfx.play(v === RNTHORN_B ? 'rnStepBack' : 'rnStroke'); }
    },

    // Standing Stroke and Ink Crescent: the cut is written on the floor, then stands up as thorns
    rnStroke(a) {
      const ang = this.atkAng, c = Math.cos(ang), n = Math.sin(ang), me = this;
      let pts;
      if (a.rnInk === 'line') pts = rnGearLine({ x: this.x + c * 30, y: this.y + n * 30 }, { x: this.x + c * a.range, y: this.y + n * a.range });
      else {
        const r = a.range * 0.85, N = 14; pts = [];
        for (let i = 0; i <= N; i++) { const q = ang - a.span / 2 + a.span * i / N, p = { x: this.x + Math.cos(q) * r, y: this.y + Math.sin(q) * r, r: 4 }; keepInRoom(p, 8); pts.push({ x: p.x, y: p.y, u: 0 }); }
      }
      this.rnStanding(pts, RN_STROKE.wait, () => this.atkP * RN_STROKE.burst, RN_STROKE.stagger, RN_STROKE.w, e => { for (const id of ['rnbrush', 'rnscythe']) if (wears(id)) me.rnInk(e, GEAR[id].time); });
      Sfx.play('rnStroke');
    },
    // Thorn Stroke: the stroke along the way he rushed
    rnThornLine(a = RNTHORN) {
      const f = this.rnFrom || this, A = RNTHORN, ang = this.atkAng;
      if (dist(f, this) < 20) return;
      const pts = rnGearLine({ x: f.x, y: f.y }, { x: this.x - Math.cos(ang) * 10, y: this.y - Math.sin(ang) * 10 });
      const P = this.skillP || 1;
      if (a.rnThorn === 'cross') { this.rnCrossLine(pts, f); return; }
      this.rnStanding(pts, A.wait, () => this.atkP * A.burst * P, A.burstStagger, A.w, null);
    },
    // A stroke of ink written in along pts (fast, from the first point), and wait seconds later it stands up as thorns:
    // dmg() to everything on it then, a lane w wide; then(e) for each one it hit
    rnStanding(pts, wait, dmg, stagger, w, then) {
      const me = this, mid = pts[pts.length >> 1];
      const ink = new RnGearInk(mid.x, Math.max(...pts.map(p => p.y)), [[wait, q => {
        q.fx.thorn(pts, { h: 40, w: 4.6, gap: 12, run: 0.12, life: 0.8 });
        if (me.dead) return;
        const d = dmg();
        for (const e of rnGearOnPath(pts, w)) if (me.strike(e, d, { id: 'RNTHORNS', kb: 60, stagger, tier: 3, echo: true }, true) && then) then(e);
        Sfx.play('rnCrack');
      }]]);
      ink.fx.stroke(pts, { w: 8, times: pts.map((_, j) => 0.14 * j / (pts.length - 1)), hold: wait + 0.3, dry: 0.9 });
      G.projectiles.push(ink);
    },
  });
}

// The seal stamped by Seal: a small vermilion block over the enemy's head, a pale mark carved in it, and a pale dot
// under it for each burst it has left. It flakes away when they are spent, the enemy dies, or its time runs out.
const RN_STAMP = ['kkkkkkkkk', 'kRRRRRRRk', 'kRpRRRpRk', 'kRpppppRk', 'kRRRpRRRk', 'kRpppppRk', 'kRpRRRpRk', 'kRRRRRRRk', 'kkkkkkkkk'];
class RnStampMark {
  constructor(e) { Object.assign(this, { e, team: 'none', dead: false, t: 0, x: e.x, y: e.y + 2, z: 0 }); }
  get h() { const e = this.e; return e.isBoss ? 150 : (e.z || 0) + (e.r || 12) * 2.6 + 34; }
  update(dt) {
    const e = this.e, S = e.rnSeal;
    this.t += dt; this.x = e.x; this.y = e.y + 2;
    if (e.dead || !S || S.n <= 0 || G.simTime >= S.until) {
      this.dead = true;
      FX.bitBurst(e.x, e.y, this.h, 8, { speed: 120, up: 80, life: 0.6, cols: RNG_FX.verm });
    }
  }
  draw(ctx) {
    const e = this.e, S = e.rnSeal; if (!S) return;
    const L = PixLayer.begin(ctx), X = Math.round(scrX(e.x, e.y) * ART_S) - 4, Y = Math.round(scrY(e.x, e.y, this.h) * ART_S) - 4;
    // (Held Seal's has a pale edge: it waits for a heavy attack)
    const col = { k: S.held ? packRGB(244, 234, 214) : packRGB(90, 14, 10), R: packRGB(196, 46, 36), p: packRGB(244, 234, 214) };
    // (it comes down onto its place in the first tenth of a second, a pixel at a time, then holds still)
    const drop = Math.max(0, 3 - Math.floor(this.t / 0.03));
    RN_STAMP.forEach((row, j) => { for (let i = 0; i < row.length; i++) L.dot(X + i, Y + j - drop, col[row[i]]); });
    for (let i = 0; i < S.n; i++) { L.dot(X + 1 + i * 3, Y + 11, col.k); L.dot(X + 2 + i * 3, Y + 11, col.p); }
    L.end();
  }
}

// ---------------------------------------------------------------- learning the skills, and the hat

{
  // a broken binding teaches Seal, a broken inked arm Thorn Stroke (once each, never in a trial); the first broken coat
  // tails give the Straw Hat
  const brk0 = RoninGeneral.prototype.breakPart;
  RoninGeneral.prototype.breakPart = function (name) {
    brk0.call(this, name);
    if (G.trial) return;
    if (name === 'binding' && !G.save.rnSealSkill) { G.save.rnSealSkill = true; learned('rnseal', 'LINK SKILL ACQUIRED'); writeSave(); }
    if (name === 'arm' && !G.save.rnThornSkill) { G.save.rnThornSkill = true; learned('rnthorn', 'LINK SKILL ACQUIRED'); writeSave(); }
    if (name === 'tails' && !G.lab && !G.watch && typeof Backs !== 'undefined') Backs.give('kasa');
  };
}

// ---------------------------------------------------------------- looks

// The Wet Brush (the Gloamblade's sword): a straight black blade that swells near its end like a loaded brush and comes
// to a fine point, a grey paper edge (no glowing line down it), a vermilion guard and a black grip. Only its colours and its width change, so it
// shows from every side the way his own sword does.
BLADES.rnbrush = {
  half: [[0, 1.1, 1.1], [0.04, 1.3, 1.3], [0.06, 3.6, 3.6], [0.09, 1.4, 1.4], [0.55, 1.5, 1.5], [0.74, 1.9, 1.9], [0.86, 2.1, 2.1], [0.95, 1.2, 1.2], [1, 0.1, 0.1]], core: [0.1, 0.11],
  tint: { steel: ['#050407', '#0e0c12', '#2a2830', '#a89e90'], guard: ['#2a0806', '#8c1c14', '#c42e24'], grip: '#0b0a0e', soul: ['#3a0a08', '#8c1c14', '#e0553a'], edgeGlow: '#e0553a' },
  slash: RNG_FX.slash, smear: ['#0b0a0e', '#2a2830', '#f4ead6'],
};
// The Ink Scythe (the Mourncaller's): its blade black with a paper-white edge, the haft black lacquer over vermilion
BLADES.rnscythe = { ...BLADES.rnbrush };
const RN_LOOK = {
  gloam: { rnbrush: { pal: { inkBlade: true, blade: BLADES.rnbrush, steel: BLADES.rnbrush.tint.steel, guard: BLADES.rnbrush.tint.guard, grip: '#0b0a0e' } } },
  mourn: { rnscythe: { pal: { inkBlade: true, rnArt: 'scythe', steel: ['#050407', '#121016', '#2a2830', '#f4ead6'], guard: ['#2a0806', '#8c1c14', '#c42e24'], haft: ['#0b0a0e', '#1e0e0c', '#4a1610', '#c42e24'] } } },
};
// (the trail a fast swing leaves: wet black ink with a paper-white edge)
const RN_SMEAR = { smear: '#0b0a0e', smearCore: '#2a2830', smearEdge: '#f4ead6' };
{
  const jobLook0 = jobLook;
  jobLook = function (job, armour = null, weapon = null) {
    const key = jobLook0(job, armour, weapon), L = RN_LOOK[job] && RN_LOOK[job][weapon];
    if (!L || !HUNTER_PAL[key]) return key;
    const k2 = `${key}:${weapon}`;
    if (!HUNTER_PAL[k2]) {
      const { chars, R, ...own } = HUNTER_PAL[key]; void chars; void R;
      HUNTER_PAL[k2] = { ...own, ...L.pal };
      STYLES[k2] = { ...(STYLES[key] || STYLES.A), ...RN_SMEAR };
    }
    return k2;
  };
}

// ---------------------------------------------------------------- the two weapons' own drawing
// Each is drawn in place of the sword or the scythe the job holds (pixel/hunter.js hunterSword, jobs/look.js jobScythe),
// from the same hand H toward the same point T, so it shows from every side and in every move as those do
// (bladeInSight, SHOW_BLADE). A weapon lent in a pair skill is drawn as the game draws it.
const RNW = (() => {
  const R = (d, m, l, h, sep = d) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) });
  return {
    ink: R('#040306', '#08070b', '#0e0d12', '#16141a', '#020203'),     // wet ink: black all through
    lac: R('#050407', '#120e14', '#2a2228', '#4e4248', '#020203'),     // black lacquer, warm where it catches the light
    verm: R('#4a0c08', '#9a2016', '#c42e24', '#e0553a', '#1a0504'),    // vermilion: the seal, the cord
    paper: PK('#f4ead6'), paperD: PK('#bdb2a0'), wash: PK('#6e6874'), washD: PK('#3a3640'), sheen: PK('#5a5660'),
    cord: PK('#c42e24'), cordD: PK('#6a120c'), drop: PK('#16141a'),
  };
})();
// The Wet Brush: a katana. Its grip black, wrapped in vermilion cord with a short tail of it off the pommel; the
// guard a square vermilion seal with a pale mark cut in it; the blade wet black lacquer-ink, a little curved, that
// goes grey and then paper-white toward its cutting edge (the grey in a slow wave, like ink running into wet paper),
// a pale point, and a bead of ink that gathers under the point and drops now and then (never in a swing up).
function rnBrushArt(H, T, P, hot, tick) {
  const C = RNW, dx = T.x - H.x, dy = T.y - H.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const at = (d, w = 0) => ({ x: H.x + ux * d - uy * w, y: H.y + uy * d + ux * w });
  const pom = at(-3.6);
  prPart();
  for (let i = 1; i <= 4; i++) prDot({ x: pom.x + Math.sin(tick * 0.6 + i * 0.8) * 0.2 * i - ux * 0.5, y: pom.y + i }, i % 2 ? C.cord : C.cordD);
  prPart();
  prCap(pom, at(1.3), 0.9, 0.9, C.lac, 0.8);
  // the cord wound round the grip: its crossings, side to side
  for (let d = -2.7, j = 0; d <= 1; d += 1.2, j++) { prDot(at(d, j % 2 ? 0.5 : -0.5), C.cord); prDot(at(d + 0.6, j % 2 ? -0.5 : 0.5), C.cordD); }
  prDot(pom, C.sheen);
  const g0 = 2.6, B = Math.max(1.5, L - g0 - 0.8), q = k => g0 + 0.8 + B * k;
  prPart();
  if (L > 9) {
    // s: the side the edge is on (the lower one on screen); the blade bows a little toward it
    const s = ux >= 0 ? 1 : -1, N = 12, sp = [], ed = [], bow = k => s * 0.75 * Math.sin(k * Math.PI);
    const ws = k => (k < 0.9 ? 1.45 - 0.3 * k : 1.2 * (1 - k) / 0.1), we = k => (k < 0.86 ? 1.95 - 0.35 * k : 1.65 * Math.max(0, 1 - k) / 0.14);
    for (let i = 0; i <= N; i++) { const k = i / N; sp.push(at(q(k), bow(k) - s * ws(k))); ed.push(at(q(k), bow(k) + s * we(k))); }
    prPoly([...sp, ...ed.reverse()], C.ink, 0);
    // the black body, then grey, then the paper edge; a dull sheen down the back
    for (let i = 0; i < 24; i++) {
      const k0 = 0.06 + 0.88 * i / 24, k1 = 0.06 + 0.88 * (i + 1) / 24;
      prLine(at(q(k0), bow(k0) + s * (we(k0) - 0.5)), at(q(k1), bow(k1) + s * (we(k1) - 0.5)), k0 < 0.12 ? C.paperD : C.paper, true);
      const wave = Math.sin(k0 * 26) * 0.35;
      prLine(at(q(k0), bow(k0) + s * (we(k0) - 1.5 + wave)), at(q(k1), bow(k1) + s * (we(k1) - 1.5 + wave)), wave > 0 ? C.wash : C.washD, true);
      if (i % 3 === 1 && k0 < 0.8) prDot(at(q(k0), bow(k0) - s * (ws(k0) - 0.5)), C.washD);
    }
    const tip = at(q(1) - 0.3, bow(1));
    prDot(tip, C.paper);
    // the bead of ink under the point: it gathers, hangs, and falls (one pixel at a time, then gone for a while)
    if (uy > -0.35) {
      const cy = tick % 28, drop = (o, col = C.drop) => prDot({ x: tip.x, y: Math.floor(tip.y) + o + 0.5 }, col);
      if (cy < 14) drop(1);
      else if (cy < 18) { drop(1); drop(2); }
      else if (cy < 20) drop(3 + (cy - 18));
    }
  } else {
    prCap(at(g0 + 0.8), at(Math.max(g0 + 1, L)), 1.3, 0.6, C.ink);
    prDot(at(Math.max(g0 + 1, L) - 0.4), C.paper);
  }
  // the guard: a square seal stamp, a pale mark cut in its face; a pale collar above it
  prPart();
  prPoly([at(g0 - 1.2, -2.9), at(g0 + 1.2, -2.9), at(g0 + 1.2, 2.9), at(g0 - 1.2, 2.9)], C.verm, 0);
  prDot(at(g0, -1.3), C.paper); prDot(at(g0 + 0.2, 1.1), C.paperD); prDot(at(g0 - 0.2, 0), C.cordD);
  prDot(at(g0 + 1.6), C.paperD);
  return [at(q(0.2)), at(q(0.95))];
}

// The Ink Scythe: a long snath of black lacquer, a pale sheen down it, bound in vermilion cord where the hands go and
// at the head, where the cord's ends hang; a lacquer cap at the butt. The blade is one stroke of a loaded brush: a
// round blot of wet ink where the brush came down at the heel, a thick wet stroke curving off it with a grey sheen
// along its back, thinning out, until near its end the ink runs dry and the stroke splits into grey streaks.
function rnScytheArt(H, T, P, hot, tick, face = 1) {
  const C = RNW, dx = T.x - H.x, dy = T.y - H.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const k = Math.max(0.25, L / HUN.blade), at = (d, w = 0) => ({ x: H.x + ux * d - uy * w, y: H.y + uy * d + ux * w });
  const top = 25 * k, butt = -8 * k, sd = Math.abs(ux) > 0.4 ? Math.sign(ux) : face >= -0.1 ? 1 : -1;
  prPart(); prCap(at(butt), at(top), 0.85, 0.75, C.lac, 0.8);
  prLine(at(butt + 0.5, -0.4 * sd), at(top - 1, -0.4 * sd), C.wash, true);
  for (const d of [-5.4, 3.6, 9.4, 15.2, 21.6]) { prLine(at(d * k, -1.3), at(d * k, 1.3), C.cord, true); prLine(at(d * k + 0.9, -1.3), at(d * k + 0.9, 1.3), C.cordD, true); }
  prPart(); prCap(at(butt), at(butt - 2.4 * k), 0.9, 0.55, C.lac);
  prDot(at(butt - 0.4), C.cord);
  // the stroke: the same crescent as the Mourncaller's own blade, solid to `dry`, then dry-brush streaks
  const N = 12, dry = 0.68, cen = t => at(top + 1.2 * k - 11 * k * t * t, sd * (18 * k * t));
  const wid = t => 2.7 * Math.pow(1 - t, 0.8) + 0.35 + (t < 0.14 ? 0.7 * (1 - t / 0.14) : 0);
  const frame = t => {
    const p = cen(t), a = cen(Math.min(1.05, t + 0.04)), b = cen(Math.max(0, t - 0.04));
    let nx = -(a.y - b.y), ny = a.x - b.x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
    const toward = (H.x - p.x) * nx + (H.y - p.y) * ny > 0 ? 1 : -1;   // (the edge faces back down the haft)
    return { p, nx: nx * toward, ny: ny * toward };
  };
  const off = (t, w) => { const f = frame(t); return { x: f.p.x + f.nx * w, y: f.p.y + f.ny * w }; };
  const spine = [], edge = [];
  for (let i = 0; i <= N; i++) { const t = dry * i / N, w = wid(t); edge.push(off(t, w)); spine.push(off(t, -w * 0.9)); }
  prPart();
  prEll(cen(0.03), 2.1 * Math.min(1, k + 0.2), 2.1 * Math.min(1, k + 0.2), C.ink, 0);
  prPoly([...spine, ...edge.slice().reverse()], C.ink, 0);
  // the wet sheen along its back, and a thin wet line along its edge (paler while he fights)
  for (let i = 1; i < N - 1; i++) prLine(spine[i], spine[i + 1], i < 7 ? C.wash : C.sheen, true);
  for (let i = 1; i < 6; i++) prLine(off(dry * i / N, -wid(dry * i / N) * 0.35), off(dry * (i + 1) / N, -wid(dry * (i + 1) / N) * 0.35), C.washD, true);
  for (let i = 3; i < N - 2; i++) prLine(edge[i], edge[i + 1], hot ? C.paperD : C.sheen, true);
  prDot(off(0.05, -wid(0.05) * 0.4), C.paperD);
  // the dry end: three streaks fanning a little apart, the ink giving out in each at its own place
  const W0 = wid(dry);
  for (const [o, end, gap] of [[-0.75, 1.02, 0.86], [0.05, 0.95, 0.8], [0.8, 0.88, 0]]) {
    for (let i = 0; i < 12; i++) {
      const t0 = dry - 0.02 + (end - dry + 0.02) * i / 12, t1 = dry - 0.02 + (end - dry + 0.02) * (i + 1) / 12;
      if (gap && t0 > gap && t0 < gap + 0.04) continue;
      const fan = 1 + 0.9 * (t0 - dry) / (1 - dry);
      prLine(off(t0, o * W0 * fan), off(t1, o * W0 * (fan + 0.07)), t0 < dry + 0.1 ? C.ink.l : i % 4 === 3 ? C.washD : C.wash);
    }
  }
  // the cord lashing the blade on at the head, its two ends hanging and stirring
  prPart(); prEll(at(top), 1.4, 1.4, C.verm, 0.6); prDot(at(top, 0.5 * sd), C.cordD);
  for (let j = 0; j < 2; j++) for (let i = 1; i <= 3; i++) {
    const o = at(top - 0.6, (j ? 0.9 : -0.9) * sd);
    prDot({ x: o.x + Math.sin(tick * 0.5 + i * 0.9 + j * 2) * 0.22 * i + (j ? 0.6 : -0.6), y: o.y + i }, i === 3 ? C.cordD : C.cord);
  }
  prPart(); prCap(at(top + 0.6), at(top + 3.6 * k), 0.75, 0.35, C.lac);
  return [cen(0.45), cen(0.85)];
}
{
  const sword0 = hunterSword, scythe0 = jobScythe;
  hunterSword = function (H, T, P, hot, tick) { return P && !P.lent && P.blade === BLADES.rnbrush ? rnBrushArt(H, T, P, hot, tick) : sword0(H, T, P, hot, tick); };
  jobScythe = function (H, T, P, hot, tick, face) { return P && !P.lent && P.rnArt === 'scythe' ? rnScytheArt(H, T, P, hot, tick, face) : scythe0(H, T, P, hot, tick, face); };
}

// The Ink Coat: a long coat of black silk, its lining vermilion, dark iron fittings
COATS.rncoat = {
  iron: ['#040305', '#0c0a0e', '#18151c', '#2a2630', '#7a7078', '#f4ead6'],
  coat: ['#050406', '#0b0a0e', '#16141a', '#242128', '#423c48'], lining: ['#5a0e0a', '#c42e24'],
};
{
  const C = COATS.rncoat, k = C.iron;
  Object.assign(C, { trim: [k[2], k[3]], leather: [k[0], k[2]], belt: k[0], buckle: k[4], legs: [k[0], k[1], k[2]], boots: [k[0], k[2], k[4]], plate: [k[1], k[2], k[3], k[4]] });
}
SETS.mourn.rncoat = { coat: ['#060507', '#0e0c10', '#1a171e', '#29252e', '#4a4350'], lining: ['#5a0e0a', '#c42e24'], hood: ['#060507', '#0e0c10', '#1a171e', '#2c2832'], iron: COATS.rncoat.iron, strap: ['#3a0a08', '#c42e24'], belt: '#0b0a0e' };
SETS.gloam.rncoat = { iron: COATS.rncoat.iron, coat: COATS.rncoat.coat, lining: COATS.rncoat.lining };

// the heavy attacks and the skills borrow poses that fit: the long line (Black Coil's), the low sweep (Venom Harvest's),
// a thrust, and the through-cut; each cut in ink
FIN.gloam.rnbrush = { ...WFIN.rnbrush, id: 'GF_RNINK', wfin: undefined };
FIN.mourn.rnscythe = { ...WFIN.rnscythe, id: 'MF_RNINK', wfin: undefined };
delete FIN.gloam.rnbrush.wfin; delete FIN.mourn.rnscythe.wfin;
Object.assign(AP, { RNLINE: AP.GF_FANG, GF_RNINK: AP.GF_FANG, RNCRES: AP.MF_FANG, MF_RNINK: AP.MF_FANG, RNSEAL: AP.VITAL, RNTHORN: AP.SEVER });
Object.assign(SLASHES, {
  RNLINE: { ...SLASHES.GF_FANG, cols: RNG_FX.slash }, GF_RNINK: { ...SLASHES.GF_FANG, cols: RNG_FX.slash },
  RNCRES: { ...SLASHES.MF_FANG, cols: RNG_FX.slash }, MF_RNINK: { ...SLASHES.MF_FANG, cols: RNG_FX.slash },
  RNSEAL: { ...SLASHES.VITAL, cols: RNG_FX.slash }, RNTHORN: { ...(SLASHES.SEVER || SLASHES.HEAVY), cols: RNG_FX.slash },
});

// ---------------------------------------------------------------- the Straw Hat, worn on the back
// A wide straw hat hung between his shoulders by its cord, its crown toward his back: seen from behind, a round of straw
// with its rings and a darker peak; from the side, edge on; from the front, its brim shows past his shoulders.
const KASA_R = (() => { const R = (d, m, l, h, sep) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) }); return {
  straw: R('#4a3a1e', '#8a6c3a', '#b4945a', '#d4b880', '#2a200e'), dark: R('#2a200e', '#4a3a1e', '#6a5430', '#8a6c3a', '#1a1408'),
}; })();
function gearKasa(P, B, Q, f, front, toViewer, away) {
  if (P.back !== 'kasa' || front !== away) return;
  const N = 18, R = 7.2, back = -4.6, up = 9.5, ring = [], ring2 = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * TAU, s = Math.sin(a), c = Math.cos(a);
    ring.push(Q(B.p(back, s * R, up + c * R * 0.92)));
    ring2.push(Q(B.p(back - 1.2, s * R * 0.55, up + c * R * 0.5)));
  }
  const peak = Q(B.p(back - 2.2, 0, up));
  prPart(); prPoly(ring, KASA_R.straw, 0.2);
  // its rings of plaited straw and the spokes to the peak, seen only from behind
  if (away) {
    for (let i = 0; i < N; i++) prLine(ring2[i], ring2[(i + 1) % N], KASA_R.straw.d, true);
    for (let i = 0; i < N; i += 3) prLine(ring[i], peak, KASA_R.straw.l, true);
    prDot(peak, KASA_R.dark.m);
  }
  for (let i = 0; i < N; i++) prLine(ring[i], ring[(i + 1) % N], KASA_R.straw.sep, true);
}
window.addEventListener('load', () => {
  if (typeof BACKS === 'undefined') return;
  BACKS.kasa = { name: 'STRAW HAT', why: "From the Ronin General's coat tails, torn after you broke them." };
  const gw = gearWings; gearWings = function (...a) { gw(...a); gearKasa(...a); };
  const icon = drawBackIcon;
  drawBackIcon = function (cx, cy, id) {
    if (id !== 'kasa') return icon(cx, cy, id);
    box(cx - 2, cy - 7, 4, 2, '#8a6c3a'); box(cx - 5, cy - 5, 10, 2, '#b4945a'); box(cx - 8, cy - 3, 16, 2, '#d4b880'); box(cx - 10, cy - 1, 20, 2, '#8a6c3a'); box(cx - 10, cy + 1, 20, 1, '#2a200e');
  };
  // first-time tips (and the tips added after ui/tutor.js read its list: put them where it looks them up)
  if (typeof TUT_FIGHT === 'undefined') return;
  TUT_FIGHT.rnBind = { title: 'THE BINDING', at: null, when: c => !!c.b && c.b.type === 'ronin' && !c.b.dead && c.b.parts && c.b.parts.binding && !c.b.parts.binding.broken && rnSealDown(c.b),
    say: () => ['While he is down under his seal, the cloth binding on his sword can be broken. Aim at the sword.', 'Broken, his Ink Stride and The Single Line hit for half, and Ink Stride leaves no thorns, until his second form.'] };
  TUT_FIGHT.rnStamp = { title: 'SEALED', at: null, when: c => G.projectiles.some(q => q instanceof RnStampMark && !q.dead),
    say: () => mutOf('rnseal') === 'B' ? [`The pale-edged seal over it is yours (Held Seal). Your hits don't burst it: your next heavy attack on it bursts it once for ${VER.rnHeld.k}× attack.`, `It waits ${VER.rnHeld.life} s.`]
      : [`The red seal over it is yours. Each of your next ${mutOf('rnseal') === 'A' ? VER.rnWide.marks : RNSEAL.marks} hits on it bursts as ink for more damage; the dots under the seal count them.`, `It lasts ${RNSEAL.life} s.`] };
  if (typeof TUTS !== 'undefined') for (const k in TUT_FIGHT) if (!TUTS[k]) TUTS[k] = TUT_FIGHT[k];
});

// ---------------------------------------------------------------- icons (the game's palette, ui/icons.js, and four of his)
Object.assign(ICON_PAL, { K: '#c42e24', P: '#f4ead6', W: '#5a5660', X: '#2a2830' });
Object.assign(ICONS, {
  // the two skills
  rnseal: [
    '................', '...ZZZZZZZZZZ...', '...ZKKKKKKKKZ...', '...ZKPKKKKPKZ...', '...ZKPPPPPPKZ...', '...ZKKKPPKKKZ...', '...ZKPPPPPPKZ...', '...ZKPKKKKPKZ...',
    '...ZKKKKKKKKZ...', '...ZZZZZZZZZZ...', '......XXXX......', '.......XX.......', '.......XX.......', '......XXXX......', '.....ZZZZZZ.....', '................',
  ],
  rnthorn: [
    '................', '................', '...........Z....', '.......Z..ZX....', '...Z..ZX..ZX..Z.', '..ZX..ZX.ZXW.ZX.', '..ZX.ZXW.ZXW.ZX.', '.ZXW.ZXW.ZXW.ZXW',
    '.ZXWZZXWZZXWZZXW', 'ZZZZZZZZZZZZZZZZ', 'XXXXXXXXXXXXXXXX', '.WWWWWWWWWWWWWW.', '................', '..P.............', '.PP.............', 'PP..............',
  ],
  iRnbrush: [
    '...............P', '.............ZZP', '............ZZP.', '...........ZZX..', '..........ZZP.Z.', '.........ZZP....', '........ZZX.....', '.......ZZP......',
    '......ZZP.......', '...JKKKP........', '...KPKK.........', '...KKPK.........', '..KJKKJ.........', '.JK.............', 'KJ..............', 'Z...............',
  ],
  iRnscythe: [
    '.....XXWWWXZZ...', '...WXZZZZZZZZZ..', '..W.W..XZZZZZZK.', '.W..W.....ZZZKJ.', 'W..W.......KK.J.', '...........ZX.K.', '..........ZX..J.', '.........KK.....',
    '........ZX......', '.......ZX.......', '......ZX........', '.....KK.........', '....ZX..........', '...ZX...........', '..KK............', '.ZZ.............',
  ],
  iRncoat: [
    '....ZZZ..ZZZ....', '...ZXXXZZXXXZ...', '..ZXXXXKKXXXXZ..', '.ZXXXXXKKXXXXXZ.', '.ZXXXXXKKXXXXXZ.', '.ZXXXXXKKXXXXXZ.', '.ZXXXXXPPXXXXXZ.', '.ZXXXXXKKXXXXXZ.',
    '.ZXXXXXKKXXXXXZ.', '.ZXXXXZ..ZXXXXZ.', '.ZXXXXZ..ZXXXXZ.', 'ZXXXXXZ..ZXXXXXZ', 'ZKXXXZ....ZXXXKZ', 'ZKXXZ......ZXXKZ', 'ZZZZ........ZZZZ', '................',
  ],
  iRnseal: [
    '................', '................', '...KKKKKKKKKK...', '...KPPKKKKPPK...', '...KKPKKKKPKK...', '...KKPPPPPPKK...', '...KKKKPPKKKK...', '...KKPPPPPPKK...',
    '...KKPKKKKPKK...', '...KPPKKKKPPK...', '...KKKKKKKKKK...', '....J......J....', '.....JJJJJJ.....', '................', '................', '................',
  ],
  mInkstone: [
    '................', '................', '...ZZZZZZZZZZ...', '..ZXXXXXXXXXXZ..', '..ZXWWWWWWWWXZ..', '..ZXWZZZZZZWXZ..', '..ZXWZZZZPZWXZ..', '..ZXWZZZZZZWXZ..',
    '..ZXWWZZZZWWXZ..', '..ZXXWWWWWWXXZ..', '..ZXXXXXXXXXXZ..', '...ZZZZZZZZZZ...', '................', '................', '................', '................',
  ],
  mGourd: [
    '.......KK.......', '......ZXXZ......', '......ZXXZ......', '.....ZXXPXZ.....', '.....ZXXXXZ.....', '......ZXXZ......', '.....ZXXXXZ.....', '....ZXXXXPXZ....',
    '...ZXXXXXXPXZ...', '...ZXXXXXXXXZ...', '...ZXXXXXXXXZ...', '...ZXXXXXXXXZ...', '....ZXXXXXXZ....', '.....ZZZZZZ.....', '......Z..Z......', '................',
  ],
  mLivink: [
    '................', '.......ZZ.......', '......ZXXZ......', '.....ZXXPXZ.....', '.....ZXXXXZ.....', '....ZXXXXXXZ....', '...ZXXXXXXXXZ...', '...ZXXKXXXXXZ...',
    '..ZXXXXXXXXXXZ..', '..ZXXXXXXKXXXZ..', '..ZXXXXXXXXXXZ..', '...ZXXXXXXXXZ...', '....ZZZXXZZZ....', '......ZZZZ......', '................', '................',
  ],
  mCoatsilk: [
    '................', '..ZZZZZZZZZZZ...', '..ZXXXXXXXXXXZ..', '..ZXWXXXXXXXXZ..', '..ZXXWXXXXXXXZ..', '..ZXXXWXXXXXXZ..', '..ZXXXXXXXXXXZ..', '..ZXXXXXXWXXXZ..',
    '..ZXXXXXXXWXXZ..', '..ZXXXXXXXXXXZ..', '..ZXXXXZXXXXXZ..', '..ZXXXZ.ZXXXZ...', '..ZXXZ...ZXZ....', '..ZXZ.....Z.....', '..ZZ............', '................',
  ],
  mBound: [
    '................', '..aaaa..........', '.aAAAAa.........', '.aA.PPAa........', '..aPKPPAa.......', '...aPPKPAa......', '....aPPPPAa.....', '.....aPKPPAa....',
    '......aPPPKAa...', '.......aPPPPAa..', '........aAAAAa..', '.........aaaa...', '................', '................', '................', '................',
  ],
});

// ---------------------------------------------------------------- the skills' versions (plan 17 section 4.3)
// Two more versions of each skill (numbers and words: data/ronin.js, VER.rn* and MUTS.rnseal / MUTS.rnthorn), opened by
// a socket on the Throne's SKILLS tab. Each job's own look over the ink, as the other boss skills' versions have
// (jobs/verlooks.js): black fire for the Gloamblade, pale rings and motes for the Mourncaller.
//   Wide Seal       the thrust ends pressed flat toward the floor (the shadow hand / the open free hand); an ink ring is
//                   written round the first enemy and the seals come down one after another; black fire round the
//                   ring / a pale ring that closes in
//   Held Seal       the thrust ends with the free hand raised, holding the seal; the seal has a pale edge; its burst is
//                   a splash of ink with black fire standing up / a pale ring and motes
//   Crossed Thorns  the rush, then the free hand (Gloamblade) or the scythe (Mourncaller) swept across, and the second
//                   stroke written at a right angle, black fire / pale motes along it
//   Step Back       pushed back low with the weapon held out ahead, the free hand down at the floor; black fire / a pale
//                   ring where he pushed off, and along the stroke
const RNSEAL_W = { ...RNSEAL, id: 'RNWIDE', rnSeal: 'wide' };
const RNSEAL_H = { ...RNSEAL, id: 'RNHELD', rnSeal: 'held' };
const RNTHORN_X = { ...RNTHORN, id: 'RNCROSS', rnThorn: 'cross' };
// (Step Back moves him back itself: move is negative; plant keeps him from stepping in or walking during it, and pos
// 'none' from being routed through an enemy)
const RNTHORN_B = { id: 'RNBACK', wind: 0.08, hold: 0.02, active: 0.16, rec: 0.34, range: 60, span: 0.6, mult: 0, stagger: 0, kb: 0, tier: 2, move: -VER.rnBack.move, hitAt: 1, plant: true, pos: 'none', rnThorn: 'back' };
const RN_VERS = { rnseal: { A: RNSEAL_W, B: RNSEAL_H }, rnthorn: { A: RNTHORN_X, B: RNTHORN_B } };
const RN_JOBC = { gloam: ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'], mourn: ['#1c1a2a', '#6c6488', '#d6c8f0', '#ffffff'] };
const rnJob = () => (typeof JOB !== 'undefined' && RN_JOBC[JOB.on] ? JOB.on : null);
// a moment from now (gone with the room)
const rnLater = (t, fn) => G.projectiles.push({ team: 'none', dead: false, t: 0, x: 0, y: 0, z: 0, update(dt) { this.t += dt; if (this.t >= t) { this.dead = true; fn(); } }, draw() {} });
// the job's mark at (x, y), k how much: black fire low on the floor / a soft pale ring and motes rising
function rnJobMark(x, y, k = 1, z = 6) {
  const j = rnJob(), C = RN_JOBC[j];
  if (!C) return;
  if (j === 'gloam') for (let i = 0; i < Math.round(3 * k); i++) FX.flame(x + rand(-10, 10) * k, y + rand(-6, 6) * k, { h: rand(14, 22) * Math.min(1.4, k), w: rand(6, 8), life: rand(0.35, 0.5), cols: [C[0], C[1], C[2]] });
  else { FX.ring(x, y, 4, 26 * k, C[2], 0.45, 2); FX.bitBurst(x, y, z, Math.round(5 * k), { speed: 50, up: 90, life: 0.7, cols: [C[3], C[2], C[1]] }); }
}
// the same along a stroke as it is written (wait seconds from now, over 0.14 s)
function rnJobLine(pts, wait = 0) {
  const j = rnJob(), C = RN_JOBC[j];
  if (!C) return;
  pts.forEach((p, i) => { if (i % 2) return; rnLater(wait + 0.14 * i / pts.length, () => {
    if (j === 'gloam') FX.flame(p.x + rand(-5, 5), p.y + rand(-4, 4), { h: rand(12, 20), w: 6, life: 0.4, cols: [C[0], C[1], C[2]] });
    else FX.bitBurst(p.x, p.y, 8, 2, { speed: 30, up: 70, life: 0.6, cols: [C[3], C[2]] });
  }); });
}

Object.assign(Player.prototype, {
  // Wide Seal (kind 'wide') and Held Seal ('held'): what the thrust does to the first enemy it hits (gearHit above)
  rnSealVer(e, kind) {
    if (kind === 'held') {
      this.rnStamp(e, RNSEAL.marks, VER.rnHeld.life, true, true);
      rnJobMark(e.x, e.y, 0.8, e.isBoss ? 90 : 40);
      Sfx.play('rnHeldSeal');
      return;
    }
    const V = VER.rnWide, x = e.x, y = e.y;
    const near = G.enemies.filter(o => o !== e && !o.dead && !o.hidden && o.team !== 'ally' && o.state !== 'corpse' && (o.z || 0) <= 70 && dist(o, e) - (o.r || 10) < V.r).sort((a, b) => dist(a, e) - dist(b, e));
    this.rnStamp(e, V.marks, RNSEAL.life, false, true);
    near.forEach((o, i) => rnLater(0.05 * (i + 1), () => { if (!o.dead) this.rnStamp(o, V.marks, RNSEAL.life, false, true); }));
    // the ring written round the first, starting on his side
    const a0 = angTo(e, this), N = 28, pts = [];
    for (let i = 0; i <= N; i++) { const q = a0 + TAU * i / N, p = { x: x + Math.cos(q) * V.r, y: y + Math.sin(q) * V.r, r: 4 }; keepInRoom(p, 8); pts.push({ x: p.x, y: p.y, u: 0 }); }
    const ink = new RnGearInk(x, y + V.r);
    ink.fx.stroke(pts, { w: 6, times: pts.map((_, j) => 0.22 * j / N), hold: 0.6, dry: 0.9 });
    G.projectiles.push(ink);
    const j = rnJob(), C = RN_JOBC[j];
    if (j === 'gloam') for (let i = 0; i < 8; i++) { const q = a0 + TAU * i / 8; rnLater(0.22 * i / 8, () => FX.flame(x + Math.cos(q) * V.r, y + Math.sin(q) * V.r, { h: rand(16, 24), w: 7, life: 0.5, cols: [C[0], C[1], C[2]] })); }
    else if (C) { FX.ring(x, y, V.r, 24, C[3], 0.55, 2); FX.ring(x, y, V.r, V.r * 0.6, C[2], 0.4, 2); FX.bitBurst(x, y, 10, 10, { speed: 60, up: 80, life: 0.8, cols: [C[3], C[2]] }); }
    Sfx.play('rnWideSeal', near.length);
  },
  // Held Seal: a heavy attack on it bursts it once
  rnHeldBurst(e) {
    const V = VER.rnHeld, z = e.isBoss ? 80 : (e.z || 0) + 26;
    e.rnSeal.n = 0;
    this.strike(e, this.atkP * V.k * (this.skillP || 1), { id: 'RNHELDBURST', kb: 160, stagger: V.stagger, tier: 3, echo: true }, true);
    FX.bitBurst(e.x, e.y, z, 20, { speed: 280, up: 240, life: 0.8, cols: [RNG_FX.ink[0], RNG_FX.ink[1], RNG_FX.verm[2], RNG_FX.ink[3]] });
    const ink = new RnGearInk(e.x, e.y + 1);
    ink.fx.splash({ x: e.x, y: e.y, u: z }, 20, 0, Math.PI, 1.3); ink.fx.wisp({ x: e.x, y: e.y, u: z }, 5);
    G.projectiles.push(ink);
    const j = rnJob(), C = RN_JOBC[j];
    if (j === 'gloam') for (let i = 0; i < 7; i++) FX.flame(e.x + rand(-14, 14), e.y + rand(-8, 8), { h: rand(30, 44), w: rand(8, 10), life: rand(0.45, 0.6), cols: [C[0], C[1], C[2]] });
    else if (C) { FX.ring(e.x, e.y, 10, 90, C[3], 0.5, 3); FX.ring(e.x, e.y, 6, 60, C[2], 0.45, 2); FX.bitBurst(e.x, e.y, z, 14, { speed: 90, up: 140, life: 0.9, cols: [C[3], C[2], C[1]] }); }
    Cam.shake(5, 0.18);
    Sfx.play('rnHeldBurst');
  },
  // Crossed Thorns: the rush's stroke (pts, from f), and a second one across its middle, a moment after
  rnCrossLine(pts, f) {
    const V = VER.rnCross, P = this.skillP || 1, me = this, ang = this.atkAng + Math.PI / 2, c = Math.cos(ang), n = Math.sin(ang);
    const m = { x: (f.x + this.x) / 2, y: (f.y + this.y) / 2 }, L = V.len / 2, dmg = () => me.atkP * V.mult * P;
    this.rnStanding(pts, RNTHORN.wait, dmg, RNTHORN.burstStagger, RNTHORN.w, null);
    const side = rnGearLine({ x: m.x - c * L, y: m.y - n * L }, { x: m.x + c * L, y: m.y + n * L });
    rnLater(0.08, () => {
      if (me.dead) return;
      me.rnStanding(side, RNTHORN.wait - 0.08, dmg, RNTHORN.burstStagger, RNTHORN.w, null);
      rnJobLine(side, 0);
      Sfx.play('rnCross');
    });
  },
  // Step Back: the stroke in front of where he landed, toward the cursor
  rnBackLine() {
    const V = VER.rnBack, ang = this.atkAng, c = Math.cos(ang), n = Math.sin(ang), me = this, P = this.skillP || 1;
    const pts = rnGearLine({ x: this.x + c * 30, y: this.y + n * 30 }, { x: this.x + c * (30 + V.len), y: this.y + n * (30 + V.len) });
    this.rnStanding(pts, V.wait, () => me.atkP * V.burst * P, RNTHORN.burstStagger, RNTHORN.w, null);
    rnJobLine(pts, 0);
    Sfx.play('rnStroke');
  },
});
{
  const P0 = Player.prototype, st0 = P0.startAttack;
  P0.startAttack = function (a, kind, moving) {
    const r = st0.call(this, a, kind, moving);
    if (a === RNTHORN_B) { this.iframes = Math.max(this.iframes || 0, VER.rnBack.safe); rnJobMark(this.x, this.y, 1.2); }
    else if (a === RNSEAL_W || a === RNSEAL_H || a === RNTHORN_X) rnJobMark(this.x, this.y, 0.6);
    return r;
  };
}

// their poses, each job's own, from that job's thrust (Vital Thrust's) and rush (Severance's; the Mourncaller's reap)
function rnVerPoses(job) {
  const V = AP.VITAL, S = AP.SEVER;
  if (job === 'gloam') {
    AP.RNWIDE = { G: V.G, S: mod(V.S, { hL: { f: 34, s: -6, u: 12 }, crouch: 22, leanF: 0.55 }), F: mod(V.F, { hL: { f: 32, s: -8, u: 8 }, crouch: 24, leanF: 0.5 }) };
    AP.RNHELD = { G: V.G, S: mod(V.S, { hL: { f: 4, s: -16, u: 96 } }), F: mod(V.F, { hL: { f: 6, s: -16, u: 100 } }) };
    AP.RNCROSS = { G: S.G, S: S.S, F: mod(S.F, { hL: { f: 14, s: -34, u: 58 }, twist: 0.5 }) };
    AP.RNBACK = { G: mod(V.G, { crouch: 20 }), S: mod(V.G, { crouch: 28, leanF: 0.35, hR: { f: 38, s: 12, u: 30 }, hL: { f: 30, s: -10, u: 8 } }), F: mod(V.G, { crouch: 26, leanF: 0.3, hR: { f: 40, s: 12, u: 28 }, hL: { f: 34, s: -10, u: 6 } }) };
  } else if (job === 'mourn') {
    const Rp = AP.REAP || S;
    AP.RNWIDE = { G: V.G, S: mod(V.S, { hL: { f: 30, s: -10, u: 16 }, crouch: 20, leanF: 0.5 }), F: mod(V.F, { hL: { f: 28, s: -12, u: 12 }, crouch: 22, leanF: 0.46 }) };
    AP.RNHELD = { G: V.G, S: mod(V.S, { hL: { f: 8, s: -14, u: 92 } }), F: mod(V.F, { hL: { f: 10, s: -14, u: 96 } }) };
    AP.RNCROSS = { G: S.G, S: S.S, F: Rp.F };
    AP.RNBACK = { G: mod(V.G, { crouch: 18 }), S: mod(V.G, { crouch: 26, leanF: 0.32, hR: { f: 34, s: 18, u: 26 }, hL: { f: 22, s: -8, u: 20 } }), F: mod(V.G, { crouch: 24, leanF: 0.28, hR: { f: 36, s: 18, u: 24 }, hL: { f: 24, s: -8, u: 18 } }) };
  } else {
    AP.RNWIDE = AP.RNHELD = AP.RNSEAL; AP.RNCROSS = AP.RNTHORN;
    AP.RNBACK = { G: AP.RNSEAL.G, S: mod(AP.RNSEAL.G, { crouch: 26, leanF: 0.3 }), F: mod(AP.RNSEAL.G, { crouch: 24, leanF: 0.28 }) };
  }
}
rnVerPoses(rnJob());
{ const use0 = jobUse; jobUse = function (job) { use0(job); rnVerPoses(job); }; }
Object.assign(SLASHES, { RNWIDE: SLASHES.RNSEAL, RNHELD: SLASHES.RNSEAL, RNCROSS: SLASHES.RNTHORN });

// their sockets on the Throne's SKILLS tab: the last row of the right page, either side of Millstone's
if (typeof TREES !== 'undefined') {
  Object.assign(TREES.skills.at, { sRnseal: [470, 408], sRnthorn: [718, 408] });
  TREES.skills.links.push('sRnseal sMill', 'sMill sRnthorn');
}
if (typeof GLYPHS !== 'undefined') Object.assign(GLYPHS, {
  rnseal: ['ccccccccc', 'cwwwwwwwc', 'cw.....wc', 'cw.www.wc', 'cw.w.w.wc', 'cw.www.wc', 'cw.....wc', 'cwwwwwwwc', 'ccccccccc'],
  rnthorn: ['........w', '.....c.w.', '......w..', '...c.w.c.', '....w....', '.c.w.c...', '..w......', '.w.c.....', 'w........'],
});

// their sounds: wood stamps, a brush on paper and ink, with the path's tail (black fire's crackle / a small pale bell),
// from the music's own samples (core/sfx-samples.js); never wc3-library
(() => {
  const K = Sfx.kit, { tone, noise, swish, ring, burst, thump } = K, smp = (i, o) => K.smp && K.smp(i, o), R = (a, b) => a + Math.random() * (b - a);
  const job = () => (K.job ? K.job() : null);
  const paper = (t, dur, vol) => noise(dur, R(2200, 2800), R(900, 1300), vol, 0.7, 'bandpass', t);
  const tail = (t = 0, k = 1) => {
    const j = job();
    if (j === 'gloam') { smp('taiko', { t, st: -6, lp: 500, vol: 0.18 * k }); noise(0.3 * k + 0.1, 380, 140, 0.06 * k, 0.9, 'lowpass', t); for (let i = 0; i < 3; i++) burst({ t: t + R(0, 0.25), dur: 0.02, f: R(500, 1400), q: 2.5, vol: 0.06 * k }); }
    else if (j === 'mourn') { smp('rin', { t, k: 0, st: 7, hp: 900, vol: 0.14 * k }); ring({ t, f: R(2300, 2600), dur: 0.5, vol: 0.018 * k, parts: [1, 2.01] }); }
  };
  const stamp = (t = 0, k = 1) => { thump({ t, f0: 170, f1: 70, dur: 0.16 * k, vol: 0.4 * k }); burst({ t, dur: 0.03, f: 1300, q: 2, vol: 0.2 * k }); smp('gmwood', { t, st: -5, vol: 0.25 * k }); };
  Sfx.add({
    // Wide Seal: one stamp, a brush drawn round, then the other seals coming down softly one after another (n of them)
    rnWideSeal(n = 0) { stamp(0, 1.1); smp('taiko', { vol: 0.3, lp: 2200 }); paper(0.02, 0.26, 0.1); for (let i = 0; i < Math.min(n, 5); i++) stamp(0.05 * (i + 1), 0.45); tail(0.1, 0.7); },
    // Held Seal: the stamp, and a low held note under it
    rnHeldSeal() { stamp(0, 0.9); tone(196, 196, 0.6, 'sine', 0.035, 0.04); tone(294, 294, 0.5, 'sine', 0.02, 0.06); tail(0.08, 0.5); },
    // Held Seal's burst: a big drum and a wet splash with drips
    rnHeldBurst() {
      smp('odaiko', { st: -2, vol: 0.5 }); smp('taiko', { t: 0.02, vol: 0.35 }); thump({ f0: 130, f1: 45, dur: 0.3, vol: 0.5 });
      noise(0.4, 900, 250, 0.16, 0.8, 'lowpass', 0.02);
      for (let i = 0; i < 6; i++) { const t = 0.08 + Math.random() * 0.4, f = R(600, 1100); tone(f, f * 1.8, 0.05, 'sine', 0.04, t); }
      tail(0.06, 1);
    },
    // Crossed Thorns: the second stroke flicked across
    rnCross() { paper(0, 0.18, 0.12); swish({ t: 0.02, dur: 0.16, f0: 700, fp: 2600, f1: 900, q: 1.3, vol: 0.3 }); smp('gmwood', { t: 0.03, st: 2, vol: 0.18 }); tail(0.05, 0.6); },
    // Step Back: a quick push back, cloth and air
    rnStepBack() { smp('shime', { st: 2, vol: 0.22 }); swish({ dur: 0.2, f0: 1200, fp: 2400, f1: 500, q: 1, vol: 0.35 }); tail(0.05, 0.6); },
  });
})();

// ---------------------------------------------------------------- the brush and the scythe write their swings in ink
// (user, 2026-12-09: "I want this weapon to give sort of ink effects to attacks too, just the autos maybe")
// With The Wet Brush (Gloamblade) or The Ink Scythe (Mourncaller) in hand, each light and heavy attack (not skills) is
// written in the air as one brushstroke of his ink along the blade's path in place of the job's band of light: it lands
// thin, swells through the middle of the swing and lifts off in dry bristle streaks, flicking drops off its end and
// dripping, then dries grey and flakes away. While wet it has a faint pale-grey wash round it, so it shows on a dark
// floor as on his pale gravel. The sparks off the blade become drops of ink that land as blots; a hit throws ink off
// what it hit, the swing's way; a heavy attack's stroke is bigger, and leaves a short wash of ink on the floor where it
// comes down, and a blot under what it hit. Looks only: no number or timing changes. (jobs/look.js draws no violet
// smoke and no embers on these two blades: P.inkBlade, set in RN_LOOK above.)
const rnInkSwing = P => !!P && P === G.player && P.state === 'attack' && (P.kind === 'light' || P.kind === 'smash') && !!P.atk &&
  ((typeof JOB !== 'undefined' && JOB.on === 'gloam' && wears('rnbrush')) || (typeof JOB !== 'undefined' && JOB.on === 'mourn' && wears('rnscythe')));
// his gravel is pale, the other floors dark: the palest grey ink left on a floor may go (see RN_FLOOR_TOP, ronin-fx.js)
const rnPaleFloor = () => G.gate === 'temple' && !!G.room && !!G.room.def && !!G.room.def.boss;
const RN_SWING = {
  light: { hold: 0.1, dry: 0.3, fade: 0.38, wk: 0.5, wmin: 6, wmax: 11, hang: 1, drops: 3, hit: 4, life: 1.5 },
  smash: { hold: 0.2, dry: 0.42, fade: 0.5, wk: 0.62, wmin: 10, wmax: 17, hang: 2, drops: 6, hit: 7, life: 2.1, wash: 15, blot: 9 },
};
const RN_RIM = [RN_INK.pale[0], RN_INK.pale[1], RN_INK.pale[2]];
const RN_HITC = { c: '#f4ead6', dark: '#0b0a0e', burst: '#5a5660', bits: ['#f4ead6', '#5a5660', '#0b0a0e'] };
const rnHitNow = () => { const P = G.player; return !!P && P.rnHitAt === G.simTime && rnInkSwing(P); };

// ink on the floor and drops in the air, laid by a swing (its floor ink rests at the floor's own palest tone)
class RnSwingInk extends RnGearInk {
  constructor(x, y) { super(x, y); this.top = rnPaleFloor() ? 6 : 3; }
  update(dt) {
    const t0 = RN_FLOOR_TOP; RN_FLOOR_TOP = this.top;
    try { super.update(dt); } finally { RN_FLOOR_TOP = t0; }
    // (a swing's drops dry off the floor sooner than his: one swing after another would leave the floor spotted)
    for (const q of this.fx.splats) if (!q.short) { q.short = true; Object.assign(q.T, { hold: Math.min(q.T.hold, 0.25), dry: 0.6, rest: Math.min(q.T.rest, 0.3), fade: 0.6 }); q.life = 0.02 + q.T.hold + q.T.dry + q.T.rest + q.T.fade + 0.3; }
    if (this.dead && this.fx.washes.length) this.dead = false;
    if (!this.fx.washes.length && !this.fx.drops.length && !this.fx.splats.length) this.dead = true;
  }
  // a short wash of ink bleeding into the floor at (x, y), r ground units, wait seconds from now
  wash(x, y, r, life, wait = 0) {
    const [X, Y] = rnScr(x, y), q = { t: -wait };
    q.ink = new InkWash(X, Y, Math.max(2, r * ART_S), { seed: Math.floor(rand(1e5)), grain: rnPaleFloor() && typeof rnRake === 'function' ? rnRake : null, reach: 0.5, tilt: 0.7 });
    q.T = { grow: 9, hold: life * 0.25, dry: life * 0.3, rest: 0.2, fade: life * 0.35, top: this.top };
    q.life = q.T.hold + q.T.dry + q.T.rest + q.T.fade + 0.3;
    this.fx.washes.push(q);
  }
}

{
  // the swing's stroke, built once as it starts (art pixels on screen), from the shape FX.drawSlashes would cut
  const build = (o, P, K) => {
    const src = o.src, x0 = src.x, y0 = src.y, z0 = (o.z ?? 36) + (src.z || 0), ang = o.ang ?? P.atkAng, c = Math.cos(ang), n = Math.sin(ang);
    const Pt = (f, sd, u) => ({ x: scrX(x0 + f * c - sd * n, 0) * ART_S, y: scrY(0, y0 + f * n + sd * c, Math.max(2, z0 + u)) * ART_S, gx: x0 + f * c - sd * n, gy: y0 + f * n + sd * c });
    const pts = [];
    let end;
    if (o.thrust) {
      const len = o.len || 150;
      for (let i = 0; i <= 10; i++) pts.push(Pt(len * (0.12 + 0.88 * i / 10), 0, 0));
      end = pts[pts.length - 1];
    } else {
      const tl = Math.abs(o.tilt || 0) > 0.8 ? Math.sign(o.tilt) * lerp(Math.abs(o.tilt), 0.72, n * n) : o.tilt || 0, ct = Math.cos(tl), sn = Math.sin(tl);
      const span = Math.abs(o.a1 - o.a0), N = Math.ceil(8 + span * 7), r = (o.r || 100) - (o.w || 30) * 0.3;
      for (let i = 0; i <= N; i++) { const q = lerp(o.a0, o.a1, i / N), sd = Math.sin(q) * r; pts.push(Pt(Math.cos(q) * r, sd * ct, sd * sn)); }
      // (where it strikes: the part of the cut straight ahead of him, or its nearest end; a wide sweep ends beside or behind him)
      const q = clamp(0, Math.min(o.a0, o.a1), Math.max(o.a0, o.a1)), sd = Math.sin(q) * r * 0.85;
      end = Pt(Math.cos(q) * r * 0.85, sd * ct, sd * sn);
    }
    const W = clamp((o.w || 30) * ART_S * K.wk, K.wmin, K.wmax), sweep = Math.max(0.03, o.sweep || 0.05), seed = Math.floor(rand(1e5)) + 1;
    const T = { write: sweep, hold: K.hold, dry: K.dry, rest: 0, fade: K.fade, air: 1, top: 7 };
    const ground = pts.reduce((a, p) => a + scrY(p.gx, p.gy, 0) * ART_S, 0) / pts.length;
    const M = inkStroke(pts, { w: W, seed, speed: f => 0.4 + 0.5 * f, press: false, start: 0.35, lift: 0.5, splay: 2, dryness: 1.3, flick: true, curl: o.a1 > o.a0 ? 1 : -1, hang: K.hang, ground, hair: 0.8, T });
    // (written in as fast as the blade goes: FX.drawSlashes' head is easeOut over the sweep)
    M.retime(f => 1 - Math.sqrt(Math.max(0, 1 - f)));
    return { M, T, pale: rnPaleFloor(), sx0: scrX(x0, y0) * ART_S, sy0: scrY(x0, y0, 0) * ART_S, ox: 0, oy: 0, end };
  };

  let eat = -1;   // (the sparks player.js throws off the blade right after the slash: drops of ink instead)
  const slash0 = FX.slash;
  FX.slash = o => {
    const P = G.player;
    if (!o || o.src !== P || !rnInkSwing(P)) return slash0(o);
    const K = RN_SWING[P.kind], D = build(o, P, K);
    eat = G.simTime;
    // the heavy attack's stroke comes down into the floor: a short wash where it ends
    if (P.kind === 'smash') {
      const ink = new RnSwingInk(D.end.gx, D.end.gy + 1);
      ink.wash(D.end.gx, D.end.gy, K.wash, 1.4, Math.max(0.03, o.sweep || 0.05) * 0.8);
      ink.fx.splash({ x: D.end.gx, y: D.end.gy, u: 6 }, 3, P.atkAng, 1.2, 0.6);
      G.projectiles.push(ink);
    }
    // (kept in FX.slashes, so it is drawn at his depth and lives its own time; drawn by FX.drawSlashes below, not as light)
    return slash0({ ...o, cols: RNG_FX.slash, shade: undefined, big: false, rnInk: D, life: K.life });
  };

  const bits0 = FX.bitBurst;
  FX.bitBurst = (x, y, z, n, o = {}) => {
    const P = G.player;
    if (eat !== G.simTime || !rnInkSwing(P)) return bits0(x, y, z, n, rnHitNow() && !o.cols ? { ...o, cols: RN_HITC.bits } : o);
    eat = -1;
    const K = RN_SWING[P.kind], ink = new RnSwingInk(x, y);
    ink.fx.splash({ x, y, u: z }, K.drops, o.ang ?? P.atkAng, (o.spread || 0.5) + 0.3, P.kind === 'smash' ? 1 : 0.75);
    G.projectiles.push(ink);
  };

  // the line of light the game cuts across what was hit, and its sparks, in ink: a paper-white line with a black edge
  // (a crit keeps its gold)
  const cut0 = FX.cut, burst0 = FX.burst;
  FX.cut = (x, y, z, a, len, w, o = {}) => cut0.call(FX, x, y, z, a, len, w, rnHitNow() && !o.c ? { ...o, c: RN_HITC.c, dark: RN_HITC.dark } : o);
  FX.burst = (x, y, n, color, ...r) => burst0.call(FX, x, y, n, rnHitNow() && color === '#9fc0ff' ? RN_HITC.burst : color, ...r);

  // the strokes, at his depth: a faint pale wash one pixel round the wet ink (so black reads on a dark floor), then the ink
  const draw0 = FX.drawSlashes;
  FX.drawSlashes = function (ctx, st) {
    const S0 = this.slashes;
    if (!S0.some(s => s.rnInk)) return draw0.call(this, ctx, st);
    const mine = S0.filter(s => s.rnInk);
    this.slashes = S0.filter(s => !s.rnInk);
    try { draw0.call(this, ctx, st); } finally { this.slashes = S0; }
    const L = PixLayer.begin(ctx);
    for (const s of mine) {
      const D = s.rnInk, o = s.src || s;
      if (!Depth.in(o.y + 0.5)) continue;
      // (it goes with him while it is being cut, then stays where it was cut)
      if (s.t <= s.sweep) { D.ox = scrX(o.x, o.y) * ART_S - D.sx0; D.oy = scrY(o.x, o.y, 0) * ART_S - D.sy0; }
      const ox = Math.round(D.ox), oy = Math.round(D.oy), px = new Map();
      // (pixels keyed (X + 65536) * 262144 + (Y + 65536))
      const sink = { put: (x, y, c) => { px.set((Math.round(x) + ox + 65536) * 262144 + Math.round(y) + oy + 65536, c); } };
      const dot = (k, c) => { const X = Math.floor(k / 262144); L.dot(X - 65536, k - X * 262144 - 65536, c); };
      D.M.render(sink, s.t, D.T); inkHangDraw(sink, D.M, s.t, D.T);
      // (on his pale gravel a faint one-pixel wash; on a dark floor a paler rim two pixels wide, so the black shows)
      const pale = D.pale, wet = inkStage(s.t, D.T).s, a = Math.floor(clamp(1 - wet / 2.6, 0, 1) * 4) / 4 * (pale ? 0.4 : 0.75);
      if (a > 0) {
        const N4 = [262144, -262144, 1, -1], ring = new Set();
        for (const k of px.keys()) for (const d of N4) { const j = k + d; if (!px.has(j)) ring.add(j); }
        const rim = rnPx(RN_RIM, a);
        if (!pale) {
          const rim2 = rnPx(RN_RIM, a * 0.45), out = new Set();
          for (const k of ring) for (const d of N4) { const j = k + d; if (!px.has(j) && !ring.has(j)) out.add(j); }
          for (const j of out) dot(j, rim2);
        }
        for (const j of ring) dot(j, rim);
      }
      for (const [k, c] of px) dot(k, c);
    }
    L.end();
  };

  // a hit throws ink off what it hit, the way the blade went; a heavy attack leaves a blot under it
  const P0 = Player.prototype, hit0 = P0.gearHit;
  P0.gearHit = function (e, dmg, a, fin, isSkill) {
    hit0.call(this, e, dmg, a, fin, isSkill);
    if (isSkill || a.echo || !rnInkSwing(this) || this.atk !== a) return;
    this.rnHitAt = G.simTime;   // (the game's own hit marks just after this, in this frame, take ink colours: below)
    const K = RN_SWING[this.kind], z = e.isBoss ? 70 : (e.z || 0) + 22 * (e.def ? e.def.s || 1 : 1), ink = new RnSwingInk(e.x, e.y + 1);
    ink.fx.splash({ x: e.x, y: e.y, u: z }, K.hit, angTo(this, e), this.kind === 'smash' ? 0.7 : 0.5, this.kind === 'smash' ? 1 : 0.75);
    if (this.kind === 'smash') ink.wash(e.x + rand(-4, 4), e.y + rand(-2, 3), K.blot * (e.isBoss ? 1.6 : 1), 1.6, 0.05);
    G.projectiles.push(ink);
  };
}
