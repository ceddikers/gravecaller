'use strict';
// A signature as an event (docs/plan/17 section 7), without stopping the fight. The damage is unchanged.
//   1. the call: the hunter's own command pose (base: the sword pointed; Gloamblade: the shadow arm thrown forward;
//      Mourncaller: the scythe raised), 0.3 s, only when he is free, never locking him; and a low call
//   2. the shadow answers: a violet aura under it and bright eyes for the move, its name and its move above it in
//      its grade's colour ("ASHFANG: PACK HOWL")
//   3. the room dims by a fifth for 0.4 s (not during a boss's own staging)
//   4. weight on the first hit: a 0.06 s hit-stop, a push of the camera, cracks and shade on the floor; and when it
//      is over, the whole signature's damage in large violet numbers
//   5. boss shadows: a strip with its face slides in at the left edge for a moment
// A free one (Twin Signature) gets the aura and the total only.

const SIGFX = { call: 0.3, dim: 0.2, dimT: 0.4, stop: 0.06, punch: 0.025, after: 0.7, strip: 1.1, aura: '#8a6cff' };

// the call poses (anim/player-poses.js has the base hunter's 'point')
PP.sigGloam = pz({ crouch: 9, leanF: 0.45, twist: -0.6, hR: { f: -10, s: 18, u: 44 }, hL: { f: 46, s: 0, u: 70 }, bYaw: 2.0, bPitch: -0.3, k: 2.6, st: stn(10, 4, 5, 1, [12, -4], [-9, 5]) });
PP.sigMourn = pz({ crouch: -1, leanF: -0.1, twist: 0.2, hR: { f: 6, s: 12, u: 100 }, hL: { f: 10, s: -12, u: 84 }, bYaw: 0.2, bPitch: 1.3, k: 2.4, st: stn(13, -1, -3, -1, [7, -5], [-6, 5]) });

const SigFx = {
  list: [], strip: null, dimOn: 0, dimBase: 0,
  // a shadow's signature has started
  start(w, free) {
    const S = SIGS[w.type], def = SHADOW_DEFS[w.type], grade = w.sh ? w.sh.grade : 0;
    const F = w.sigFx = { t: 0, dealt: 0, landed: false, free, off: 0 };
    this.list.push(w);
    if (!w.sigDraw0) {
      w.sigDraw0 = w.draw;
      w.draw = function (ctx, alpha) {
        const f = this.sigFx;
        if (f && !this.dead) SigFx.aura(ctx, this, f);
        // (bright eyes: 'buffed' is a getter, so it is covered for the one draw)
        if (f) Object.defineProperty(this, 'buffed', { value: true, configurable: true });
        try { return this.sigDraw0(ctx, alpha); } finally { if (f) delete this.buffed; }
      };
    }
    if (free) return;
    const name = (def && def.name) || w.type;
    FX.text(w.x, w.y, `${name}: ${S && S.name ? S.name : 'SIGNATURE'}`.toUpperCase(), GRADE_COL[grade] || '#c8b4ff', 13, (w.r || 30) * 2.2 + 50);
    // (on top of the room's own dimness; never in a boss's staging)
    if (!G.cine && !Stage.lbTo && !(this.dimOn > 0)) { this.dimBase = Stage.dimTo; Stage.darken(Stage.dimTo + SIGFX.dim); this.dimOn = SIGFX.dimT; }
    if (def && def.boss) this.strip = { type: w.type, name, move: S && S.name, col: GRADE_COL[grade] || '#c8b4ff', t: 0 };
  },
  // the hunter's call, as the order is given
  call() {
    const p = G.player, j = G.save && G.save.job;
    if (!p) return;
    p.gesture(j === 'gloam' ? 'sigGloam' : j === 'mourn' ? 'sigMourn' : 'point', SIGFX.call);
    Sfx.play('sigCall');
    // (the Gloamblade's shadow arm throws a puff of shade the way it points)
    if (j === 'gloam' && p.gest) { const a = p.thU || 0; FX.burst(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30, 12, '#8a6cff', { z: 50, speed: 220 }); shadeBurst(p.x + Math.cos(a) * 40, p.y + Math.sin(a) * 40, 6, 30, 10); }
  },
  // a blow from a shadow in its signature landed on t (hp: before)
  landed(w, t, hp) {
    const F = w.sigFx;
    if (hp !== undefined && t.hp !== undefined) F.dealt += Math.max(0, hp - Math.max(0, t.hp));
    if (F.landed) return;
    F.landed = true;
    if (F.free) return;
    G.hitstop = Math.max(G.hitstop || 0, SIGFX.stop);
    Cam.punch && Cam.punch(SIGFX.punch);
    if (!t.isBoss || (t.z || 0) < 40) FX.crack(t.x, t.y, 50 + (t.r || 20));
    shadeBurst(t.x, t.y, 14, 60, t.r || 20);
    FX.ring(t.x, t.y, 10, 70 + (t.r || 20), SIGFX.aura, 0.35, 6);
    Sfx.play('sigLand');
  },
  // its shadow on the floor goes violet and breathes, with a few rising motes
  aura(ctx, w, F) {
    const k = clamp(F.t / 0.12, 0, 1) * (F.off ? clamp(1 - F.off / SIGFX.after, 0, 1) : 1);
    if (k <= 0) return;
    const x = scrX(w.x, w.y), y = scrY(w.x, w.y), r = (w.r || 30) * (1.5 + 0.12 * Math.sin(G.time * 9)), a = ctx.globalAlpha;
    ctx.globalAlpha = a * 0.34 * k; ctx.fillStyle = SIGFX.aura;
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), Math.round(r), Math.round(r * TILT), 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = a * 0.5 * k; ctx.fillStyle = '#e4d8ff';
    ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y), Math.round(r * 0.55), Math.round(r * 0.55 * TILT), 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = a;
  },
  update(dt) {
    if (this.dimOn > 0 && (this.dimOn -= dt) <= 0 && Math.abs(Stage.dimTo - this.dimBase - SIGFX.dim) < 1e-6) Stage.darken(this.dimBase);
    if (this.strip && (this.strip.t += dt) > SIGFX.strip) this.strip = null;
    for (const w of this.list) {
      const F = w.sigFx;
      if (!F) continue;
      F.t += dt;
      if (Math.random() < dt * 14 && !w.dead) FX.bit(w.x + rand(-1, 1) * (w.r || 30), w.y + rand(-0.5, 0.5) * (w.r || 30), { z: 4, vx: 0, vy: 0, vz: rand(60, 120), grav: 0, life: 0.5, cols: ['#e4d8ff', '#8a6cff', '#2a1660'] });
      if (!w.sig || w.dead) F.off += dt;
      if (F.off > SIGFX.after || F.t > 12) {
        if (F.dealt >= 1 && G.settings.numbers !== 'off') FX.text(w.x, w.y, Math.round(F.dealt), '#c8a8ff', F.free ? 18 : 26, (w.r || 30) * 2 + 70);
        w.sigFx = null;
      }
    }
    this.list = this.list.filter(w => w.sigFx);
  },
  // the strip: its face and its move, sliding in at the left edge
  drawStrip() {
    const S = this.strip;
    if (!S) return;
    const t = S.t, k = t < 0.18 ? smooth(t / 0.18) : t > SIGFX.strip - 0.25 ? smooth((SIGFX.strip - t) / 0.25) : 1, w = 330, h = 92, x = -w + w * k + 18, y = 236, a = ctx.globalAlpha;
    ctx.globalAlpha = a * k;
    ctx.fillStyle = 'rgba(10,6,24,0.86)'; ctx.fillRect(Math.round(x), y, w, h);
    ctx.fillStyle = S.col; ctx.fillRect(Math.round(x), y, w, 2); ctx.fillRect(Math.round(x), y + h - 2, w, 2);
    try { drawPortrait(S.type, Math.round(x) + 8, y + 8); } catch (e) { /* (a shadow with no face yet) */ }
    txt(S.name.toUpperCase(), Math.round(x) + 96, y + 38, 18, '#ffffff', 'left', 800, 2);
    if (S.move) txt(S.move.toUpperCase(), Math.round(x) + 96, y + 64, 12, S.col, 'left', 700, 2);
    ctx.globalAlpha = a;
  },
  clear() { this.list = []; this.strip = null; this.dimOn = 0; this.dimBase = 0; },
};

{
  // 1. the call, when the wheel gives the order
  const cw0 = closeWheel;
  closeWheel = function () {
    const before = G.player ? G.player.auth : 0;
    cw0();
    if (G.player && G.player.auth < before) SigFx.call();
  };
  // 2. the signature starts
  const ts0 = trySignature;
  trySignature = function (w) {
    const free = !!(w.sigNext && w.sigNext.free), had = w.sig;
    ts0(w);
    if (w.sig && w.sig !== had) SigFx.start(w, free);
  };
  // 4. its blows: the first one's weight, and the total
  // (whose blow it is: the shadow itself, a thing it threw, or whatever it set off while it was being updated, since
  //  some moves strike with a bare spot { x, y, r } for the source)
  const owner = src => (src && src.sigFx ? src : src && src.owner && src.owner.sigFx ? src.owner : SigFx.cur && SigFx.cur.sigFx ? SigFx.cur : null);
  for (const C of [Wolf, Monster]) {
    if (!Object.prototype.hasOwnProperty.call(C.prototype, 'update')) continue;
    const up0 = C.prototype.update;
    C.prototype.update = function (...a) {
      if (!this.sigFx) return up0.apply(this, a);
      const was = SigFx.cur; SigFx.cur = this;
      try { return up0.apply(this, a); } finally { SigFx.cur = was; }
    };
  }
  const lb0 = landBlow;
  landBlow = function (ally, t, dmg, src, o) {
    const w = ally && owner(src), hp = t.hp, r = lb0(ally, t, dmg, src, o);
    if (w && r && w.sigFx) SigFx.landed(w, t, hp);
    return r;
  };
  const hs0 = hitShape;
  hitShape = function (src, shape, dmg, opts) {
    const w = src && src.team === 'ally' && owner(src);
    if (!w) return hs0(src, shape, dmg, opts);
    const before = new Map(G.enemies.filter(e => !e.dead).map(e => [e, e.hp]));
    const r = hs0(src, shape, dmg, opts);
    if (w.sigFx) for (const [e, hp] of before) if (e.hp !== hp) SigFx.landed(w, e, hp);
    return r;
  };
  // the clock, and nothing carried between rooms
  const step0 = simStep;
  simStep = function (dt) { step0(dt); SigFx.update(dt); };
  const hud0 = drawHud;
  drawHud = function (...a) { const r = hud0(...a); SigFx.drawStrip(); return r; };
  const stage0 = Stage.reset;
  Stage.reset = function () { SigFx.clear(); return stage0.call(this); };
}

// 5. its own sounds: a low call as it is ordered, and the first blow's thud under the shadow's own
(() => {
  const { tone, noise, ring, burst, thump } = Sfx.kit;
  Sfx.add({
    sigCall() { tone(73, 110, 0.5, 'sine', 0.16); tone(110, 165, 0.45, 'triangle', 0.06, 0.04); noise(0.4, 180, 900, 0.07, 1.1, 'bandpass'); ring({ t: 0.1, f: 880, dur: 0.6, vol: 0.025, parts: [1, 1.5] }); },
    sigLand() { thump({ f0: 120, f1: 36, dur: 0.4, vol: 0.55 }); burst({ dur: 0.3, f: 700, f1: 90, type: 'lowpass', vol: 0.3 }); },
  });
})();
