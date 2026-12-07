'use strict';
// Vorn's two transformations, long and shown in full (docs/plan/16, section 6; the user, 2026-12-07: "transitions
// should be epic with drawn out animations"). The first time (and with CUTSCENES set to full) they play at full
// length: about 14 s into form 2, about 18 s into the domain. Later tries play them twice as fast. He can't be hurt
// during either (they are staged); the hunter can still move.
// Loaded after demon-swords3.js: replaces DM_ACTS.change and DM_ACTS.domain.

// a hand's place in the world: 'L' / 'R' front, 'bR' / 'bL' the back arms' hands
const dmHandAt = (T, k) => { const J = T.rig && T.rig.J; if (k[0] === 'b') { const a = J && J[k]; return a ? { ...a[2] } : { x: T.x, y: T.y, u: 60 }; } return T.hand(k); };
// a tear opened by a hand, a little up and out from it
function dmSceneTear(T, k, out = 1) {
  const h = dmHandAt(T, k), sd = k.endsWith('L') ? -1 : 1, a = T.dir + sd * Math.PI / 2;
  const p = { x: h.x + Math.cos(a) * 18 * out, y: h.y + Math.sin(a) * 18 * out, u: h.u + 22 };
  dmArms(T).tear(p, { ang: sd * 0.5, len: 60, open: 0.22, shut: 0.9, big: 1.4 });
  dmSnd(T, 'dmTear', 0.8); return p;
}
// the swords he pulls out of the sky in the domain: all but his own and the sealed one
const DM_SKY = () => VORN_SWORDS.filter(S => !S.sealed && S.id !== 'night').map(S => S.id);

Object.assign(DM_ACTS, {
  // ======================================================== the transformation (65%): about 14 s
  change: {
    form: 1, dur: 14.0, staged: true,
    keys: [
      { t: 0, p: { form: true, grow: 0, wing: 0 } },
      // 1. he stops: the sword lowered, he looks at the cut on his arm, and laughs
      { t: 0.6, p: { ...DM_IDLE, grow: 0, wing: 0, crouch: 0, head: 0.3, turn: 0.4, tilt: -0.1, hR: { f: 10, s: 12, u: -24 }, wy: -0.4, wp: -1.2, hL: { f: 14, s: 4, u: 6 } } },
      { t: 1.1, p: { head: -0.26, turn: 0, tilt: 0.14, shrug: 1.3 }, mood: 'grin' },
      { t: 1.5, p: { head: -0.32, shrug: 0.8 } },
      // 2. the aura wakes: arms out a little, chin down, the floor's shadows lift round him
      { t: 2.2, p: { head: 0.1, tilt: 0, shrug: 0.4, hR: { f: 4, s: 18, u: -18 }, hL: { f: 4, s: -18, u: -14 }, hot: 0.25 } },
      { t: 3.4, p: { head: 0.16, hot: 0.4 } },
      // 3. the cracks: he clenches; red light through his skin, the horns grind longer
      { t: 3.6, p: { grow: 0, wing: 0, crouch: 4, lean: 0.14, shrug: 1.4, hR: { f: 8, s: 12, u: -10 }, hL: { f: 8, s: -12, u: -10 }, hot: 0.8 } },
      { t: 5.4, p: { crouch: 6, lean: 0.2, shrug: 1.6, head: 0.2, hot: 1 } },
      // 4. the arms: bent double, the back arms tear out and open their hands
      { t: 5.9, p: { crouch: 14, lean: 0.62, head: 0.42, shrug: 1.8, hR: { f: 10, s: 10, u: -34 }, hL: { f: 10, s: -10, u: -34 }, grow: 0.05 } },
      { t: 6.4, p: { grow: 0.3, bR: { f: -8, s: 18, u: 30 }, bL: { f: -8, s: -18, u: 30 }, xy: 1.2, xp: 1.2, yy: -1.2, yp: 1.2 } },
      { t: 7.4, p: { grow: 1, crouch: 12, bR: { f: -2, s: 30, u: 18 }, bL: { f: -2, s: -30, u: 18 }, xy: 1.6, xp: 0.5, yy: -1.6, yp: 0.5 } },
      { t: 8.0, p: { crouch: 11, bR: { f: 2, s: 28, u: 10 }, bL: { f: 2, s: -28, u: 10 } } },
      // 5. the wings: he straightens and they burst open
      { t: 8.4, p: { crouch: 2, lean: -0.16, head: -0.22, shrug: 0.4, wing: 0.15, spread: 0.2 } },
      { t: 8.8, p: { wing: 1, spread: 1.35, flap: 0.8, hR: { f: 2, s: 22, u: -6 }, hL: { f: 2, s: -22, u: -6 }, bR: { f: -4, s: 32, u: 26 }, bL: { f: -4, s: -32, u: 26 } } },
      { t: 10.2, p: { spread: 1.15, flap: 0, head: -0.1, lean: -0.06 } },
      // 6. the swords: three hands reach up into three tears, one after another
      { t: 10.7, p: { hL: { f: 4, s: -24, u: 40 }, vy: -0.6, vp: 1.5 } },
      { t: 11.1, p: { hL: { f: 6, s: -16, u: 18 }, vy: -0.3, vp: 0.9 } },
      { t: 11.3, p: { bR: { f: 2, s: 30, u: 44 }, xy: 1.2, xp: 1.5 } },
      { t: 11.7, p: { bR: { f: -2, s: 24, u: 22 }, xy: 0.9, xp: 0.75 } },
      { t: 11.9, p: { bL: { f: 2, s: -30, u: 44 }, yy: -1.2, yp: 1.5 } },
      { t: 12.3, p: { bL: { f: -2, s: -24, u: 22 }, yy: -0.9, yp: 0.75 } },
      // 7. lift-off: one beat, up, and down into form 2
      { t: 12.7, p: { ...DM_IDLE2, crouch: 10, spread: 0.5, flap: -0.6 } },
      { t: 13.0, p: { z: 80, crouch: 0, spread: 1.3, flap: 0.9, legs: [[3, 6, -42], [-4, -6, -38]] } },
      { t: 13.5, p: { z: 70, flap: -0.4 } },
      { t: 14.0, p: { ...DM_IDLE2, z: 0, legs: null } },
    ],
    ev: [
      [0.02, T => { T.bareL = true; T.bareR = true; T.bareRB = true; dmSnd(T, 'dmStill'); T.sceneShot = { z: 1.3, k: 0.85, up: 60 }; }],
      [1.0, T => dmSnd(T, 'dmLaugh')],
      // the aura wakes: feathers of shadow lift off the floor and turn round him
      ...[1.8, 2.2, 2.6, 3.0, 3.4].map(t => [t, T => { DmAura.gust(T, 10, 0.5); T.fx.ring(T.x, T.y, 30, 140, 0.8, 'dust'); }]),
      [2.0, T => dmSnd(T, 'dmSink', 0.6)],
      // the cracks and the horns
      [3.6, T => { T.form = 2; T.full = null; dmSnd(T, 'dmCrack'); dmShake(T, 3, 0.3); const J = T.rig.J; if (J && J.chest) T.fx.burst(J.chest.x, J.chest.y, J.chest.u, 16, 0.8); }],
      [4.4, T => { dmSnd(T, 'dmGrind', 0.8); T.sceneShot = { z: 1.45, k: 0.9, up: 80 }; }],
      [5.0, T => { dmSnd(T, 'dmCrack', 0.7); const J = T.rig.J; if (J && J.head) T.fx.burst(J.head.x, J.head.y, J.head.u, 10, 0.6); }],
      // the arms tear out
      [6.3, T => { dmSnd(T, 'dmTear'); dmShake(T, 6, 0.5); const J = T.rig.J; if (J && J.chest) { T.fx.burst(J.chest.x, J.chest.y, J.chest.u + 10, 40, 1.4); T.fx.flame(J.chest.x, J.chest.y, J.chest.u + 20, 1); } T.sceneShot = { z: 1.2, k: 0.8, up: 70 }; }],
      [7.3, T => dmSnd(T, 'dmSnap', 0.7)],
      // the wings: a ring of wind and feathers thrown across the hall
      [8.75, T => {
        T.fx.ring(T.x, T.y, 30, 760, 1.0); T.fx.ring(T.x, T.y, 10, 520, 0.8, 'dust'); T.fx.ring(T.x, T.y, 10, 380, 0.7, 'pale');
        DmAura.gust(T, 60, 1.6); dmShake(T, 10, 0.7); dmSnd(T, 'dmWing'); dmSnd(T, 'dmWave');
        T.sceneShot = { z: 1.0, k: 0.7, up: 90 };
      }],
      // the swords, each from its own tear, each with its own sound
      [10.75, T => { const p = dmSceneTear(T, 'L'); T.fx.after(0.3, () => { T.bareL = false; dmSnd(T, 'dmDraw'); T.fx.spark({ ...p }, 8, 0.6); }); }],
      [11.35, T => { const p = dmSceneTear(T, 'bR'); T.fx.after(0.3, () => { T.bareR = false; dmSnd(T, 'dmClank', 0.6); T.fx.spark({ ...p }, 8, 0.6); }); }],
      [11.95, T => { const p = dmSceneTear(T, 'bL'); T.fx.after(0.3, () => { T.bareRB = false; dmSnd(T, 'dmGlass', 0.6); T.fx.spark({ ...p }, 8, 0.6); }); }],
      // lift-off: the window breaks, the pillars crack
      [12.95, T => { dmLift(T, 1.5); if (T.real) { DmHall.cracked = 1; Sfx.play('dmGlass'); } T.fx.ring(T.x, T.y, 30, 700, 0.9); dmShake(T, 9, 0.6); }],
      [13.9, T => { dmTouch(T, 0.8); T.sceneShot = null; T.bareL = T.bareR = T.bareRB = false; }],
    ],
  },

  // ======================================================== the domain (30%): about 18 s
  domain: {
    form: 2, dur: 18.0, staged: true,
    keys: [
      { t: 0, p: { form: true } },
      // 1. up: crouched, then straight up out of sight
      { t: 0.5, p: { ...DMF.gather, crouch: 16 } },
      { t: 0.8, p: { ...DMF.air, z: 160, flap: 0.9 } },
      { t: 2.0, p: { z: 900 } },
      // 2. the arsenal: he hangs up there, arms spread, out of sight
      { t: 6.0, p: { z: 900, spread: 1.3, hR: { f: 2, s: 22, u: 20 }, hL: { f: 2, s: -22, u: 20 }, bR: { f: 0, s: 30, u: 30 }, bL: { f: 0, s: -30, u: 30 } } },
      // 3. the ring: he drops into the middle of the hall
      { t: 6.5, p: { ...DMF.land, z: 0, crouch: 20, lean: 0.5, hR: { f: 18, s: 6, u: -36 }, wp: -1.4, hL: { f: 18, s: -6, u: -36 }, vp: -1.4, bR: { f: 14, s: 16, u: -26 }, xp: -1.3, bL: { f: 14, s: -16, u: -26 }, yp: -1.3 } },
      { t: 9.0, p: { crouch: 18, lean: 0.48 } },
      // 4. the flood: he rises as the floor goes under
      { t: 10.0, p: { ...DM_IDLE2, crouch: 2, lean: -0.06, head: -0.1, spread: 0.9 } },
      { t: 12.0, p: { head: -0.16 } },
      // 5. the moon: arms up, the swords lift out of the lake
      { t: 12.6, p: { z: 40, head: -0.26, spread: 1.2, hR: { f: 2, s: 16, u: 26 }, wy: 0.3, wp: 1.4, hL: { f: 2, s: -16, u: 26 }, vy: -0.3, vp: 1.4, bR: { f: -2, s: 26, u: 32 }, xp: 1.4, bL: { f: -2, s: -26, u: 32 }, yp: 1.4, hot: 1 } },
      { t: 15.0, p: { z: 40 } },
      // 6. the crown: form 3, all four arms spread wide
      { t: 15.4, p: { ...DM_IDLE3, z: 30, head: -0.24, spread: 1.4, hR: { f: 4, s: 26, u: 6 }, hL: { f: 4, s: -26, u: 6 }, bR: { f: -2, s: 34, u: 20 }, bL: { f: -2, s: -34, u: 20 }, hot: 1 }, mood: 'grin' },
      { t: 17.0, p: { head: -0.3, spread: 1.45 } },
      { t: 18.0, p: { ...DM_IDLE3 } },
    ],
    ev: [
      [0.02, T => { dmSnd(T, 'dmStill'); T.sceneShot = { z: 1.15, k: 0.7, up: 80 }; }],
      [0.8, T => { dmLift(T, 2); T.flying = true; dmSnd(T, 'dmRiseUp'); }],
      // only the falling feathers while he is gone
      ...[1.2, 1.7, 2.2, 2.8].map(t => [t, T => DmAura.gust(T, 8, 0.4)]),
      // 2. tears across the whole sky, a sword in each, hilt first; the camera pulls back to show them all
      [2.2, T => {
        T.sceneShot = { z: 0.72, k: 1, up: 220, at: T.real ? { x: PIT.cx, y: PIT.cy } : { x: T.home.x, y: T.home.y } };
        const ids = DM_SKY(), C = T.real ? { x: PIT.cx, y: PIT.cy } : { x: T.home.x, y: T.home.y }, R = T.real ? PIT.R * 0.85 : 460, A = dmArms(T);
        T.sky = [];
        ids.forEach((id, i) => T.fx.after(i * 0.12 + rand(0, 0.08), () => {
          if (!A) return;
          const a = (i / ids.length) * TAU * 1.6 + rand(-0.2, 0.2), r = R * (0.4 + 0.6 * ((i * 7) % ids.length) / ids.length);
          const p = { x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r * 0.6 - 60, u: rand(260, 420) };
          const w = A.call(id, p, { x: rand(-0.1, 0.1), y: rand(-0.1, 0.1), u: -1 }, { emerge: 0.5 });
          T.sky.push(w); if (i % 3 === 0) dmSnd(T, 'dmTear', 0.35);
        }));
      }],
      // 3. he drops into the middle, and the swords drive down round him, faster and faster
      [6.4, T => {
        T.flying = false; dmTouch(T, 2); if (T.real) G.flash = Math.max(G.flash || 0, 0.25);
        T.sceneShot = { z: 0.95, k: 0.85, up: 100 };
        const S = (T.sky || []).slice(), C = { x: T.x, y: T.y }, n = S.length; let at = 0.2;
        S.forEach((w, i) => {
          const a = (i / n) * TAU, p = dmKeep({ x: C.x + Math.cos(a) * 260, y: C.y + Math.sin(a) * 260 });
          T.fx.after(at, () => {
            if (!T.arms || !T.arms.swords.includes(w)) return;
            T.arms.fly(w, { ...p, u: 0 }, 0.14, { then: w2 => { T.arms.stick(w2, p, 0.1); } });
            T.fx.after(0.14, () => { T.fx.line(p.x, p.y, C.x + Math.cos(a) * 60, C.y + Math.sin(a) * 60, 2, { w: 8, grow: 0.12, hang: 4 }); T.fx.burst(p.x, p.y, 2, 6, 0.6); dmSnd(T, 'dmStick', 0.4); });
          });
          at += Math.max(0.05, 0.26 - i * 0.012);
        });
      }],
      // 4. the lines join; red floods the floor and the walls fall away
      [9.6, T => { T.fx.ring(T.x, T.y, 20, 300, 0.6); dmShake(T, 8, 0.6); dmSnd(T, 'dmStab'); }],
      [9.8, T => { if (T.real) { DmHall.domainTo = 1; Sfx.play('dmFlood'); } for (let i = 0; i < 8; i++) T.fx.ring(T.x, T.y, 20 + i * 30, 900, 1.6 + i * 0.1); T.sceneShot = { z: 0.85, k: 0.8, up: 140 }; }],
      // 5. the moon rises; the swords pull out of the lake and rise into the sky behind him, points down
      [12.6, T => {
        dmSnd(T, 'dmRiseUp');
        (T.sky || []).forEach((w, i) => T.fx.after(i * 0.06, () => {
          if (!T.arms || !T.arms.swords.includes(w)) return;
          const a = (i / Math.max(1, T.sky.length)) * Math.PI - Math.PI, q = { x: T.x + Math.cos(a) * rand(120, 380), y: T.y - 120 + Math.sin(a) * 60, u: rand(240, 380) };
          w.state = 'hang'; T.arms.fly(w, q, 1.1, { arc: 40, then: w2 => { w2.d = { x: 0, y: 0, u: -1 }; w2.side = vaSide(w2.d); w2.state = 'hang'; } });
          T.arms.unmake(w, 2.2 + rand(0, 0.6));
          T.fx.burst(w.x, w.y, 2, 4, 0.5);
        }));
      }],
      // 6. the crown: form 3, and the music comes in
      [15.3, T => { T.form = 3; T.full = null; dmSnd(T, 'dmBell'); T.fx.ring(T.x, T.y, 10, 500, 0.8, 'pale'); DmAura.gust(T, 30, 1); T.sceneShot = { z: 1.25, k: 0.85, up: 90 }; }],
      [17.8, T => { T.sceneShot = null; T.sky = null; }],
    ],
  },
});
DMM.change && (DMM.change.end = DM_ACTS.change.dur);

// (which hands still hold nothing during the first transformation)
{
  const up0 = DmBody.prototype.update;
  DmBody.prototype.update = function (dt) {
    up0.call(this, dt);
    if (this.m) { if (this.bareL) this.m.swordL = false; if (this.bareR) this.m.bareR = true; if (this.bareRB) this.m.bareL = true; }
  };
  const draw0 = DmBody.prototype.draw;
  DmBody.prototype.draw = function (g, o = {}) { return draw0.call(this, g, this.bareR || this.bareRB ? { ...o, cue: (o.cue || '') + 'b' + (this.bareR ? 1 : 0) + (this.bareRB ? 1 : 0) } : o); };
}

// the camera follows each scene's own framing (Vorn's shot getter falls back to its old one)
{
  const d = Object.getOwnPropertyDescriptor(Vorn.prototype, 'shot');
  Object.defineProperty(Vorn.prototype, 'shot', { configurable: true, get() { return (this.body && this.body.sceneShot) || d.get.call(this); } });
}
// the long versions the first time; later tries twice as fast. The camera is let go if a scene is cut short
{
  const ch0 = Vorn.prototype.change, dm0 = Vorn.prototype.domain;
  Vorn.prototype.change = function () { ch0.call(this); this.body.rate = this.first || sceneSeen('demonSeen') < 2 ? 1 : 2; };
  Vorn.prototype.domain = function () { dm0.call(this); this.body.rate = this.first || sceneSeen('demonSeen') < 3 ? 1 : 2; };
  const uc0 = Vorn.prototype.updateChange, ud0 = Vorn.prototype.updateDomain;
  // (the wings' ring of wind throws the hunter back; it comes at 8.75 s now, not 2.85)
  Vorn.prototype.updateChange = function () {
    const B = this.body, P = G.player;
    if (B.t > 8.75 && this.once('push2')) { const a = angTo(B, P), k = clamp(1 - dist(B, P) / 600, 0, 1); P.kx = Math.cos(a) * 800 * k; P.ky = Math.sin(a) * 800 * k; }
    this.once('push');
    if (B.done) { this.body.sceneShot = null; }
    return uc0.call(this);
  };
  Vorn.prototype.updateDomain = function () {
    if (this.body.done) { this.body.sceneShot = null; if (!G.lab) { G.save.demonSeen = Math.max(3, G.save.demonSeen || 0); writeSave(); } }
    return ud0.call(this);
  };
}
