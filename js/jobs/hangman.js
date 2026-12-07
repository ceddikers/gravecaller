'use strict';
// What Hale and Hollow's gear and skills do in a fight (the numbers and words are in data/hangman.js; the looks in
// jobs/hangman-art.js). Loaded after the jobs, so each hook here wraps the one the game already has.
//   The Verdict      heavy attacks hit harder on anything staggered, down, held or slowed; its heavy is The Drop
//   Hangman's Coat   a grab, a hold or a drag fails on him, and he takes half of that blow instead
//   Hangman's Hook   a heavy attack drags a small enemy in and marks it; a big one takes Stagger instead
//   Headsman         a held-back overhead cleave down a narrow line that wears parts down fast
//   Gallows Hook     a hooked line: a small enemy is reeled in to him, or he is reeled in to a big one

const HANG = {
  bone: ['#2a2420', '#7c7064', '#e9e2d4', '#fffaf0'],
  rope: ['#2b1e14', '#55402c', '#9a7a52', '#d8c09a'],
  slash: ['#1a1410', '#6c6050', '#e9e2d4', '#fffaf0'],
};
// small enough to be thrown about, or pinned
const hangSmall = e => !e.isBoss && !(e.def && (e.def.heavy || e.def.rooted));
// Staggered, down, held or slowed: the state The Verdict looks for. (The brothers: whichever one he is nearer)
function hangHelpless(e) {
  if (!e || e.dead) return false;
  const now = G.simTime;
  if (e.webT > now || e.gaffT > now || (e.pin && !e.pin.dead && G.projectiles.includes(e.pin))) return true;
  if (e.type === 'twins' && e.nearer) return ['down', 'getup', 'reel'].includes(e.nearer(G.player).st);
  if (e.down || ['stagger', 'down', 'stumble', 'getup', 'air'].includes(e.state)) return true;
  return G.projectiles.some(q => q instanceof Snare && q.e === e && !q.dead);
}
const isDrop = a => !!a && (a.wfin === 'verdict' || !!a.verdict);

{
  const P0 = Player.prototype;
  const resetGear0 = P0.resetGear, gearDmg0 = P0.gearDmg, gearHit0 = P0.gearHit, gearReady0 = P0.gearReady, takeHit0 = P0.takeHit, snagged0 = P0.snagged, doHit0 = P0.doHit, useSkill0 = P0.useSkill, updateAttack0 = P0.updateAttack;

  Object.assign(P0, {
    resetGear() {
      resetGear0.call(this);
      this.coatAt = 0;        // when the coat can slip a grab again
      this.hurtLast = null;   // the last blow that hurt him: how much, and when (for the coat)
    },
    gearDmg(e) {
      let k = gearDmg0.call(this, e);
      const smash = this.kind === 'smash', helpless = smash && hangHelpless(e);
      if (wears('verdict') && smash && helpless) k *= GEAR.verdict.k;
      if (smash && isDrop(this.atk) && helpless) k *= this.atk.down || WFIN.verdict.down;
      // Hangman's Hook: the next hit on what it dragged in
      if (e.gaffT > G.simTime) { k *= GEAR.gaff.k; e.gaffT = 0; }
      return k;
    },
    gearHit(e, dmg, a, fin, isSkill) {
      gearHit0.call(this, e, dmg, a, fin, isSkill);
      if (a.echo || !fin || isSkill || !wears('gaff') || e.dead) return;
      if (hangSmall(e)) this.gaffDrag(e);
      else if (e.takeHit) e.takeHit(1, this, { ang: angTo(this, e), tier: 1, kb: 0.001, stagger: GEAR.gaff.stagger, echo: true });
    },
    gearReady(id) {
      if (id === 'coat') return clamp(1 - ((this.coatAt || 0) - G.simTime) / GEAR.coat.cd, 0, 1);
      return gearReady0.call(this, id);
    },
    // Hangman's Hook: a hook out of his sleeve bites e, and the rope drags it in to his feet
    gaffDrag(e) {
      const a = angTo(e, this), d = Math.max(0, dist(this, e) - e.r - this.r - 26);
      e.kx = Math.cos(a) * d / GEAR.gaff.pull; e.ky = Math.sin(a) * d / GEAR.gaff.pull;
      e.gaffT = G.simTime + GEAR.gaff.time;
      G.projectiles.push(new HangLine(this, e, 0.28, true));
      FX.bitBurst(e.x, e.y, 26, 6, { speed: 160, up: 120, life: 0.5, cols: HANG.rope });
      Sfx.play('twLash', 0.6);
    },

    takeHit(dmg, src, opts = {}) {
      const was = this.hp, r = takeHit0.call(this, dmg, src, opts);
      if (this.hp < was) this.hurtLast = { n: was - this.hp, at: G.simTime };
      return r;
    },
    // Hangman's Coat: whatever tries to hold or drag him can't. Half the blow that came with it is given back.
    coatSlip() {
      if (!wears('coat') || this.dead || G.simTime < (this.coatAt || 0)) return false;
      this.coatAt = G.simTime + GEAR.coat.cd;
      const h = this.hurtLast;
      if (h && G.simTime - h.at < 0.3) this.hp = Math.min(this.maxHp, this.hp + h.n * (1 - GEAR.coat.k));
      this.iframes = Math.max(this.iframes || 0, 0.25);
      FX.ring(this.x, this.y, 50, 20, HANG_COL, 0.3, 6);
      FX.bitBurst(this.x, this.y, 50, 14, { speed: 240, up: 180, life: 0.6, cols: HANG.rope });
      FX.text(this.x, this.y, 'SLIPPED', HANG_COL, 13, 100);
      Sfx.play('twCoat'); Sfx.play('gearHide');
      return true;
    },
    snagged(n, most) {
      if (this.coatSlip()) return;
      snagged0.call(this, n, most);
    },

    // Headsman: light gathers along the raised edge through the last part of the wind-up, more and more of it
    updateAttack(dt) {
      updateAttack0.call(this, dt);
      const a = this.atk;
      if (this.state !== 'attack' || !a || a.id !== 'HEADSMAN' || this.slashed || !this.rig || !this.rig.J) return;
      const T = atkTimes(a), k = clamp((this.t - T.w * 0.45) / (T.h - T.w * 0.45), 0, 1);
      if (k <= 0 || Math.random() > 0.25 + k * 0.6) return;
      const b = hunterBlade(this.rig.J), q = rand(0.2, 1), job = typeof JOB !== 'undefined' ? JOB.on : null;
      const cols = job === 'gloam' ? ['#b070ff', '#f0e0ff'] : job === 'mourn' ? ['#d6c8f0', '#ffffff'] : ['#5fe2ff', '#e8ffff'];
      FX.spark(lerp(b.inner.x, b.tip.x, q), lerp(b.inner.y, b.tip.y, q), { z: lerp(b.inner.u, b.tip.u, q), vx: rand(-12, 12), vy: rand(-12, 12), vz: rand(20, 50) * (0.5 + k), life: rand(0.15, 0.3), size: rand(2, 3 + k * 3), color: cols[Math.random() < 0.6 ? 0 : 1] });
    },
    doHit(a) {
      if (a === GALLOWS) { this.throwGallows(); return; }
      doHit0.call(this, a);
      if (a === HEADSMAN || (a.id === 'HEADSMAN' && a.stay)) this.headsmanFx(a);
      else if (isDrop(a) && this.kind === 'smash') this.dropAfter(a);
    },
    useSkill(slot, moving) {
      const id = G.save.loadout[slot];
      if (id !== 'headsman' && id !== 'gallows') { useSkill0.call(this, slot, moving); return; }
      const S = SKILLS[id];
      if (!S || !ownsSkill(G.save, id) || this.cd[id] > 0) return;
      if (this.mp < S.cost && !this.sunReady()) { Sfx.play('deny'); return; }
      this.mp -= this.gearSkill(S.cost);
      if (G.run) (G.run.skillN = G.run.skillN || {})[id] = (G.run.skillN[id] || 0) + 1;
      this.cd[id] = S.cd * (1 - (typeof aspectOf === 'function' ? aspectOf('cd') : 0));
      this.bondSkill();
      this.gest = null; this.brakeT = 0; this.skidT = 0;
      if (id === 'headsman') { this.startAttack(HEADSMAN, 'skill', moving); Sfx.play('twWhet', 0.7); }
      else { this.startAttack(GALLOWS, 'skill', true); Sfx.play('twLoop', 0.6); }
    },

    // Headsman, as it lands: the floor splits along its line, and chips of stone go up
    headsmanFx(a) {
      const c = Math.cos(this.atkAng), n = Math.sin(this.atkAng), job = typeof JOB !== 'undefined' ? JOB.on : null;
      const col = job === 'gloam' ? ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'] : job === 'mourn' ? ['#1c1a2a', '#6c6488', '#d6c8f0', '#ffffff'] : HANG.bone;
      // where the blade bit the floor: a crater there, chunks thrown up out of it, dust thrown out to both sides, and the
      // split running on from it along the floor (z 2: on the stone, not floating in the air)
      const tp = this.rig && this.rig.J ? hunterBlade(this.rig.J).tip : null, d0 = tp ? clamp(Math.hypot(tp.x - this.x, tp.y - this.y), 40, 110) : 75;
      const bx = this.x + c * d0, by = this.y + n * d0;
      FX.crack(bx, by, 50);
      for (let i = 1; i < 5; i++) FX.crack(bx + c * i * 44, by + n * i * 44, 30 - i * 4);
      FX.cut(bx + c * (a.range - d0) * 0.5, by + n * (a.range - d0) * 0.5, 2, Math.atan2(n * TILT, c), (a.range - d0) * 1.05, 3, { c: col[2], dark: col[0], life: 0.42 });
      FX.bitBurst(bx, by, 4, 22, { speed: 300, up: 380, life: 0.8, cols: ['#e8e0d4', '#8a7a6c', '#3a3430'] });
      for (const sd of [-1, 1]) FX.dust(bx, by, 7, this.atkAng + sd * 1.45, { speed: 260, size: 10 });
      if (job === 'gloam') for (let i = 0; i < 6; i++) FX.flame(this.x + c * (60 + i * 36) + rand(-8, 8), this.y + n * (60 + i * 36) + rand(-5, 5), { h: 26 - i * 2, w: 8, life: 0.5 });
      if (job === 'mourn') for (let i = 0; i < 5; i++) FX.cut(this.x + c * (70 + i * 40), this.y + n * (70 + i * 40), 18, Math.atan2(Math.sin(this.atkAng + 1.4) * TILT, Math.cos(this.atkAng + 1.4)), 46, 2, { c: col[2], dark: col[0], life: 0.26 + i * 0.03 });
      Sfx.play('twAxeStone'); Sfx.play('slam');
      Cam.shake(9, 0.25);
    },
    // The Drop, as it lands: a split down its line, and every small enemy on it under a quarter of its health is
    // finished (whichever job's version of it)
    dropAfter(a) {
      const c = Math.cos(this.atkAng), n = Math.sin(this.atkAng), kill = a.kill || WFIN.verdict.kill;
      const job = typeof JOB !== 'undefined' ? JOB.on : null, cols = job === 'gloam' ? ['#0e0618', '#4a1a8c', '#b070ff', '#f6ecff'] : job === 'mourn' ? ['#1c1a2a', '#6c6488', '#d6c8f0', '#ffffff'] : HANG.bone;
      for (let i = 0; i < 5; i++) FX.crack(this.x + c * (60 + i * 52), this.y + n * (60 + i * 52), 36 - i * 4);
      FX.cut(this.x + c * a.range * 0.5, this.y + n * a.range * 0.5, 34, Math.atan2(n * TILT, c), a.range * 1.15, 5, { c: cols[2], dark: cols[0], life: 0.34 });
      FX.bitBurst(this.x + c * 120, this.y + n * 120, 6, 22, { speed: 360, up: 320, life: 0.8, cols: ['#fffaf0', cols[2], cols[1], cols[0]] });
      if (job === 'gloam') for (let i = 0; i < 8; i++) FX.flame(this.x + c * (50 + i * 34) + rand(-8, 8), this.y + n * (50 + i * 34) + rand(-5, 5), { h: 30 - i * 2, w: 9, life: 0.6 });
      if (job === 'mourn') for (let i = 0; i < 6; i++) FX.cut(this.x + c * (60 + i * 42), this.y + n * (60 + i * 42), 22, Math.atan2(Math.sin(this.atkAng - 1.4) * TILT, Math.cos(this.atkAng - 1.4)), 54, 2.2, { c: cols[2], dark: cols[0], life: 0.3 + i * 0.03 });
      const lane = Shape.cone(this.x, this.y, this.atkAng, a.span + 0.1, a.range + 10);
      for (const e of [...G.enemies]) {
        if (e.dead || e.team === 'ally' || !hangSmall(e) || !e.maxHp || e.hp >= e.maxHp * kill || (e.z || 0) > 70 || !Shape.hits(lane, e)) continue;
        if (bleedHit(e, e.hp + 1)) { FX.bitBurst(e.x, e.y, 30, 16, { speed: 300, up: 280, life: 0.7, cols: ['#fffaf0', cols[2], '#8c1c18'] }); FX.ring(e.x, e.y, 10, 60, cols[2], 0.3, 5); }
      }
      Sfx.play('twAxeStone'); Cam.shake(11, 0.3);
    },
    // Gallows Hook: the line goes out toward the cursor
    throwGallows() {
      G.projectiles.push(new GallowsLine(this, this.atkAng));
      Sfx.play('twThrow'); Sfx.play('twLash', 0.8);
    },
  });

  // Headsman wears a part down much faster than another skill
  const wearPart1 = wearPart;
  wearPart = function (b, name, v) {
    const P = G.player;
    if (P && P.atk === HEADSMAN && P.state === 'attack') v *= HEADSMAN.part;
    wearPart1(b, name, v);
  };

  // a grab twSnag would make (the brothers' loops and the Sentence) can slip too
  const twSnag0 = twSnag;
  twSnag = function (p, n, most, at) {
    if (p === G.player && p.coatSlip()) return;
    twSnag0(p, n, most, at);
  };
}

// The rope of Hangman's Hook from his hand to what it bit, for a moment, pulled taut. back: it is reeling in
class HangLine {
  constructor(from, e, life, back) { Object.assign(this, { from, e, life, back, t: 0, x: e.x, y: e.y, z: 0, dead: false }); }
  update(dt) { this.t += dt; this.x = this.e.x; this.y = this.e.y; if (this.t > this.life) this.dead = true; }
  draw(ctx) {
    const a = this.from, e = this.e, L = PixLayer.begin(ctx), k = this.t / this.life;
    const ax = scrX(a.x, a.y) * ART_S, ay = scrY(a.x, a.y, 30) * ART_S, bx = scrX(e.x, e.y) * ART_S, by = scrY(e.x, e.y, (e.z || 0) + 22) * ART_S;
    if (k > 0.8 && Math.floor(this.t * 30) % 2) { L.end(); return; }
    L.line(ax, ay + 1, bx, by + 1, packRGB(30, 20, 12, 200), 0, 0);
    L.line(ax, ay, bx, by, packRGB(170, 130, 82), 0, 0);
    L.dot(Math.round(bx), Math.round(by), packRGB(233, 226, 212));
    L.end();
  }
}

// Gallows Hook in flight: the hook going out on its rope, then whatever it does when it bites. state: out, reel, back
class GallowsLine {
  constructor(p, ang) {
    Object.assign(this, { p, ang, d: 0, st: 'out', t: 0, z: 0, dead: false, e: null, x: p.x, y: p.y });
    this.job = typeof JOB !== 'undefined' ? JOB.on : null;
  }
  get tip() { return { x: this.p.x + Math.cos(this.ang) * this.d, y: this.p.y + Math.sin(this.ang) * this.d }; }
  update(dt) {
    const P = this.p, A = GALLOWS;
    this.t += dt;
    if (P.dead) { this.dead = true; return; }
    if (this.st === 'out') {
      const was = this.d;
      this.d = Math.min(A.len, this.d + A.speed * dt);
      const a = { x: P.x + Math.cos(this.ang) * was, y: P.y + Math.sin(this.ang) * was }, b = this.tip;
      Object.assign(this, b);
      // the first enemy along this stretch of rope (a long or double body: the part of it the rope crosses)
      let best = null, bs = null, bd = 1e9;
      for (const e of G.enemies) {
        if (e.dead || e.hidden || e.team === 'ally' || e.staged || (e.z || 0) > 80) continue;
        for (const q of e.segs || [e]) {
          if (segDist(q, a, b) > (q.r || e.r || 10) + 8) continue;
          const d = dist(P, q);
          if (d < bd) { bd = d; best = e; bs = q; }
        }
      }
      if (best) { this.bite(best, bs); return; }
      // a wall or the end of the rope: it falls and comes back
      const q = { x: b.x, y: b.y, r: 6 }; keepInRoom(q, 2);
      if (this.d >= A.len || Math.hypot(q.x - b.x, q.y - b.y) > 2) { this.st = 'back'; Sfx.play('twHookStone', 0.6); FX.dust(b.x, b.y, 4, null, { speed: 100, size: 6 }); }
      return;
    }
    if (this.st === 'reel') {
      const e = this.e, k = smooth(clamp(this.t / A.reel, 0, 1));
      if (this.small) {
        // it comes to him
        if (e.dead) { this.st = 'back'; this.t = 0; return; }
        const to = { x: P.x + Math.cos(this.ang) * (P.r + e.r + A.gap * 0.4), y: P.y + Math.sin(this.ang) * (P.r + e.r + A.gap * 0.4) };
        e.x = lerp(this.from.x, to.x, k); e.y = lerp(this.from.y, to.y, k); e.kx = e.ky = 0;
        keepInRoom(e, 2);
      } else {
        // he goes to it (the part the hook bit), out of harm's way while the rope is taut
        const q = this.at(), to = { x: q.x - Math.cos(this.ang) * (q.r + P.r + A.gap), y: q.y - Math.sin(this.ang) * (q.r + P.r + A.gap) };
        P.x = lerp(this.from.x, to.x, k); P.y = lerp(this.from.y, to.y, k); P.vx = P.vy = P.kx = P.ky = 0;
        P.dashI = Math.max(P.dashI, 0.08);
        if (Math.random() < dt * 40) FX.dust(P.x, P.y, 1, this.ang + Math.PI, { speed: 140, size: 7 });
        keepInRoom(P, 2);
      }
      const q = this.at(); this.x = q.x; this.y = q.y; this.d = dist(P, q);
      if (k >= 1) {
        if (!this.small) { P.dashI = Math.max(P.dashI, A.safe); P.thU = this.ang; }
        this.dead = true;
      }
      return;
    }
    // back: the hook comes home along the rope
    this.d -= A.speed * 1.4 * dt;
    Object.assign(this, this.tip);
    if (this.d <= 0) this.dead = true;
  }
  // where the hook is: on the part of a long body it bit (found again each step, as the body moves), or on the body
  at() { const e = this.e, q = this.si >= 0 && e.segs ? e.segs[this.si] : null; return q ? { x: q.x, y: q.y, r: q.r } : { x: e.x, y: e.y, r: e.r }; }
  bite(e, seg) {
    const P = this.p, A = GALLOWS;
    this.e = e; this.si = seg && seg !== e && e.segs ? e.segs.indexOf(seg) : -1; this.small = hangSmall(e) && !e.measure; this.st = 'reel'; this.t = 0;
    const q = this.at(); this.d = dist(P, q); this.ang = angTo(P, q);
    this.from = this.small ? { x: e.x, y: e.y } : { x: P.x, y: P.y };
    P.strike(e, P.atkP * A.mult * P.skillP, { ...A, kb: 0.001, echo: true }, true);
    FX.bitBurst(e.x, e.y, (e.z || 0) + 30, 10, { speed: 200, up: 160, life: 0.5, cols: this.job === 'gloam' ? ['#f6ecff', '#b070ff', '#2a0c4c'] : this.job === 'mourn' ? ['#ffffff', '#d6c8f0', '#4a4268'] : HANG.rope });
    Sfx.play('twHookHale', 0.7); feel(2, e);
  }
  draw(ctx) {
    const P = this.p, L = PixLayer.begin(ctx), b = this.e && this.st === 'reel' ? { ...this.at(), z: this.e.z } : this.tip;
    // (from the hand that threw it)
    const h = P.rig && P.rig.J && P.state === 'attack' ? hunterHandL(P.rig.J) : { x: P.x, y: P.y, u: 32 };
    const ax = Math.round(scrX(h.x, h.y) * ART_S), ay = Math.round(scrY(h.x, h.y, h.u) * ART_S), bx = Math.round(scrX(b.x, b.y) * ART_S), by = Math.round(scrY(b.x, b.y, (b.z || 0) + (this.e ? 24 : 26)) * ART_S);
    // the rope (a shadow's thread for the Gloamblade, a pale one for the Mourncaller), sagging while it flies
    const sag = this.st === 'reel' ? 0 : Math.min(6, this.d / 80);
    const [dk, md, hi] = this.job === 'gloam' ? [packRGB(14, 6, 24), packRGB(90, 46, 210), packRGB(200, 170, 255)] : this.job === 'mourn' ? [packRGB(28, 26, 42), packRGB(170, 160, 200), packRGB(240, 236, 255)] : [packRGB(30, 20, 12), packRGB(154, 122, 82), packRGB(216, 192, 154)];
    const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 6));
    let px = ax, py = ay;
    for (let i = 1; i <= n; i++) {
      const u = i / n, x = lerp(ax, bx, u), y = lerp(ay, by, u) + Math.sin(Math.PI * u) * sag;
      // (two pixels thick, with a dark edge under it and a lit twist along it, so it reads as rope)
      L.line(px, py + 2, x, y + 2, dk, 0, 0); L.line(px, py + 1, x, y + 1, md, 0, 0); L.line(px, py, x, y, i % 3 ? md : hi, 0, 0);
      px = x; py = y;
    }
    // the hook: an iron shank on the rope's end and a wide bent tine with a barbed point, outlined
    const c = Math.cos(this.ang), s = Math.sin(this.ang) * TILT, P2 = (f, sd) => [bx + c * f - s * sd, by + s * f + c * sd];
    const HOOK = [[-5, 0], [2, 0], [4, 1.5], [4.5, 3.5], [3, 5], [0.5, 5.2], [-1.5, 4]], BARB = [[-1.5, 4], [-0.5, 2.6]];
    for (const [w, col] of [[1, dk], [0, hi]]) {
      for (const pts of [HOOK, BARB]) for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = P2(...pts[i - 1]), [x1, y1] = P2(...pts[i]);
        L.line(x0, y0 + w, x1, y1 + w, col, 0, 0);
        if (w) L.line(x0 + w, y0, x1 + w, y1, col, 0, 0);
      }
    }
    L.dot(Math.round(P2(2, 0)[0]), Math.round(P2(2, 0)[1]), md);
    L.end();
  }
}

// ---------------------------------------------------------------- learning the skills, and the parts in the fight

{
  // a broken haft teaches Headsman, a broken hook Gallows Hook (once each, never in a trial)
  const brk0 = Twins.prototype.breakPart;
  Twins.prototype.breakPart = function (name) {
    brk0.call(this, name);
    if (G.trial) return;
    if (name === 'haft' && !G.save.haleSkill) { G.save.haleSkill = true; learned('headsman', 'LINK SKILL ACQUIRED'); writeSave(); }
    if (name === 'hook' && !G.save.hollowSkill) { G.save.hollowSkill = true; learned('gallows', 'LINK SKILL ACQUIRED'); writeSave(); }
  };
}
