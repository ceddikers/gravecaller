'use strict';
// Red Vorn: Vorn in the Red Moon Hall (world/red.js). What he gains is written only in docs/plan/SPOILERS-red-gates.md.
// Everything here runs only when b.red is set, so a normal fight is exactly as it was. Loaded after demon-raid.js.

const DM_RED = {
  hall: { n: 6, every: 0.5, first: 0.9, warn: 0.75, w: 58, rift: 3.2, riftW: 30 },
  debt: { most: 8, r: 110, warn: 1.1 },
  sever: { n: 8, every: 0.7, first: 1.0, warn: 0.62, band: 120, off: 900 },
  lamp: [255, 60, 70],
};
Object.assign(DM_BLOWS, {
  rhall: { dmg: 34, shove: 520 }, rrift: { dmg: 10, shove: 0, down: false },
  rdebt: { dmg: 38, shove: 560 },
  rsever: { dmg: 40, shove: 600 },
});
const DMRR = { red: packRGB(255, 40, 56, 255), deep: packRGB(96, 6, 20, 255), hot: packRGB(255, 210, 196, 255), pale: packRGB(236, 240, 255, 255) };
const dmrrA = (c, a) => ((c & 0x00ffffff) | (Math.round(clamp(a, 0, 1) * 255) << 24)) >>> 0;
// a point on the hall's wall, at angle a from the middle
const dmRim = (a, inset = 20) => ({ x: PIT.cx + Math.cos(a) * (PIT.R - inset), y: PIT.cy + Math.sin(a) * (PIT.R - inset) });

const DM_RED_MOVES = {
  // ---------------------------------------------------------------- Hall of Tears (form 2)
  // tears open in the hall's wall, one after another round it; out of each a blade is fired across the lake at you.
  // Each leaves a rift in the floor along its line for a few seconds: the lake you can stand on gets smaller
  hall: {
    form: 2, dur: 5.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.5, p: { ...DM_IDLE2, head: -0.15, spread: 1.1, hR: { f: 6, s: 16, u: 30 }, wy: 0.4, wp: 1.3, bR: { f: 2, s: 26, u: 24 }, bL: { f: 2, s: -26, u: 24 } } },
      ...[...Array(DM_RED.hall.n)].map((_, i) => ({ t: DM_RED.hall.first + DM_RED.hall.warn + i * DM_RED.hall.every, p: { twist: i % 2 ? 0.4 : -0.4, hR: { f: 18, s: i % 2 ? -10 : 18, u: 14 }, wp: 0.2 } })),
      { t: 5.6, p: { form: true } },
    ],
    ev: [
      [0.3, T => { T.hallA = rand(TAU); dmSnd(T, 'dmStill'); }],
      ...[...Array(DM_RED.hall.n)].map((_, i) => [DM_RED.hall.first + i * DM_RED.hall.every, T => {
        const K = DM_RED.hall, a = (T.hallA || 0) + i * (TAU / K.n) * 2.5, from = T.real ? dmRim(a) : { x: T.home.x + Math.cos(a) * 520, y: T.home.y + Math.sin(a) * 520 };
        const q = T.aimAt(), ang = Math.atan2(q.y - from.y, q.x - from.x), len = T.real ? PIT.R * 2 : 1040;
        dmArms(T).tear({ ...from, u: 60 }, { ang: ang + Math.PI / 2, len: 54, shut: K.warn + 0.4 });
        T.fx.warn(dmLane(from.x, from.y, ang, len, K.w), K.warn, 'rhall', { from, then: () => {
          T.fx.line(from.x, from.y, from.x + Math.cos(ang) * len, from.y + Math.sin(ang) * len, 30, { w: 16, grow: 0.04 });
          dmSnd(T, 'dmLine', 0.7); dmShake(T, 4, 0.2);
          // the rift it leaves
          T.fx.addLive({ life: K.rift, fragile: false, rift: true, from, ang, len, tick: 0.3,
            step(T2, dt, h) { if ((h.tick -= dt) <= 0) { h.tick = 0.5; h.got = new Set(); dmHit(T2, 'rrift', dmLane(h.from.x, h.from.y, h.ang, h.len, K.riftW), h, h.from); } },
            ground(L, T2, h) {
              const k = Math.min(1, h.t / 0.2) * Math.min(1, (h.life - h.t) / 0.5), n = 40;
              let [px, py] = dmScr(h.from.x, h.from.y);
              for (let j = 1; j <= n; j++) {
                const d = h.len * j / n, wob = Math.sin(j * 1.9 + h.from.x) * 6, x = h.from.x + Math.cos(h.ang) * d - Math.sin(h.ang) * wob, y = h.from.y + Math.sin(h.ang) * d + Math.cos(h.ang) * wob, [X, Y] = dmScr(x, y);
                L.line(px, py, X, Y, dmrrA(DMRR.deep, k)); L.line(px, py - 1, X, Y - 1, dmrrA(j % 5 ? DMRR.red : DMRR.hot, k * (0.7 + 0.3 * Math.sin(h.t * 8 + j)))); px = X; py = Y;
              }
            } });
        } });
      }]),
    ],
  },

  // ---------------------------------------------------------------- Blood Debt (form 3)
  // every hit you took in his last form left your blood on the lake where you stood; he calls it all in at once
  debt: {
    form: 3, dur: 3.4,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.6, p: { ...DM_IDLE3, head: -0.25, spread: 1.3, hL: { f: 10, s: -12, u: 26 }, vp: 1.4, hR: { f: 4, s: 18, u: 4 } }, mood: 'grin' },
      { t: 1.5, p: { head: 0.2, hL: { f: 14, s: -10, u: 6 }, vp: -0.4 } },
      { t: 3.4, p: { form: true } },
    ],
    ev: [
      [0.5, T => {
        const K = DM_RED.debt, b = T.boss, P = T.real ? G.player : T.aimAt();
        const marks = (b && b.debt && b.debt.length) ? b.debt.slice() : [{ x: P.x, y: P.y }];
        if (b) b.debt = [];
        dmSnd(T, 'dmSink'); dmSnd(T, 'dmEyes');
        for (const m of marks) T.fx.warn(dmCircle(m, K.r), K.warn, 'rdebt', { then: () => { T.fx.ring(m.x, m.y, 10, K.r + 40, 0.4); T.fx.burst(m.x, m.y, 4, 16, 0.9); dmSnd(T, 'dmPop'); dmShake(T, 5, 0.25); } });
      }],
    ],
  },

  // ---------------------------------------------------------------- Severed Moon (form 3)
  // the moon cut in two: crescent stripes sweep in from either side of the lake by turns, each wave lying in the last one's gaps.
  sever: {
    form: 3, dur: 5.6,
    keys: [
      { t: 0, p: { form: true } },
      { t: 0.6, p: { ...DM_IDLE3, z: 60, head: -0.3, spread: 1.4, hR: { f: 4, s: 14, u: 34 }, wp: 1.5, hL: { f: 4, s: -14, u: 34 }, vp: 1.5 } },
      { t: 1.0, p: { z: 60, hR: { f: 20, s: 22, u: -6 }, wp: -0.8, hL: { f: 20, s: -22, u: -6 }, vp: -0.8 } },
      { t: 5.0, p: { ...DM_IDLE3 } },
      { t: 5.6, p: { form: true } },
    ],
    ev: [
      [0.4, T => { dmSnd(T, 'dmMoon'); dmShake(T, 4, 0.5); }],
      // one wave at a time, from either side by turns, so only one set of stripes is ever shown
      ...[...Array(DM_RED.sever.n)].map((_, j) => {
        const K = DM_RED.sever, side = j % 2;
        return [K.first + j * K.every, T => {
          // stripes of crescent across the whole lake, every other one; the side's next wave takes the ones between
          const M = dmMid(T), Rm = T.real ? PIT.R : 560, cx = M.x + (side ? 1 : -1) * K.off, ang = side ? Math.PI : 0, bands = [];
          for (let r0 = K.off - Rm - K.band + (Math.floor(j / 2) % 2) * K.band; r0 < K.off + Rm; r0 += 2 * K.band) bands.push({ k: 'band', x: cx, y: M.y, ang, span: 1.6, r0, r: r0 + K.band });
          T.fx.warn(bands, K.warn, 'rsever', { then: () => { dmSnd(T, 'dmCut', 0.6); for (const q of bands) T.fx.ring(cx, M.y, q.r0 + K.band / 2 - 20, q.r0 + K.band / 2 + 20, 0.3, 'pale'); } });
        }];
      }),
    ],
  },
};
// they stay out of a normal fight: in his acts only when red (below), and in the lab only in a Red Gate
for (const id in DM_RED_MOVES) DM_ACTS[id] = DM_RED_MOVES[id];
Object.assign(DMM, { hall: { far: 2000, link: 5.2 }, debt: { far: 2000, link: 2.8 }, sever: { far: 2000, link: 5.0 } });
for (const id in DM_RED_MOVES) DMM[id].end = DM_ACTS[id].dur;
Object.assign(RANGES.demon, { hall: 'any:16', debt: 'any:12', sever: 'any:18' });
const DM_RED_SETS = [[], [['hall'], ['hall', 'four'], ['rain', 'hall'], ['wake', 'hall']], [['debt'], ['sever'], ['sever', 'debt'], ['mirage', 'debt'], ['abyss', 'debt'], ['sever', 'unseen']]];
// Plan 21 build 8e: Vorn had 51 moves. The five raid moves and three of his swords (Sheathed, Ribbon, Hundred, the last of
// each form's arsenal) are Red Vorn's only now: every set that uses one moves from his fight to the Red one.
const DM_RED_ONLY = ['wake', 'rush', 'mirage', 'abyss', 'slice', 'iai', 'ribbon', 'hundred'];
DM_FIGHT.acts.forEach((A, i) => {
  const red = A.sets.filter(q => q.some(m => DM_RED_ONLY.includes(m)));
  A.sets = A.sets.filter(q => !red.includes(q));
  DM_RED_SETS[i].push(...red.filter(q => !DM_RED_SETS[i].some(r => r.join() === q.join())));
});
let dmRedActs = null;
const dmRedActsNow = () => dmRedActs || (dmRedActs = DM_FIGHT.acts.map((A, i) => ({ ...A, sets: [...A.sets, ...DM_RED_SETS[i]] })));

{
  const VP = Vorn.prototype, get = k => Object.getOwnPropertyDescriptor(VP, k).get;
  const might = get('dmgMult'), name = get('barName'), seam0 = VP.seam, strike0 = VP.strike, light0 = VP.light;
  Object.defineProperty(VP, 'dmgMult', { get() { return might.call(this) * (this.red ? RED.bossDmg : 1); }, configurable: true });
  Object.defineProperty(VP, 'barName', { get() { const n = name.call(this); return !this.red ? n : this.act === 1 ? 'VORN, THE RED SWORDSMAN' : this.act === 2 ? 'VORN, FOUR RED SWORDS' : 'VORN, THE RED MOON'; }, configurable: true });
  // his moves picked from his acts with the Red ones added
  VP.seam = function () {
    if (!this.red) return seam0.call(this);
    const A = DM_FIGHT.acts; DM_FIGHT.acts = dmRedActsNow();
    try { return seam0.call(this); } finally { DM_FIGHT.acts = A; }
  };
  // in his last form, every hit he lands leaves the hunter's blood where it landed (the Blood Debt)
  VP.strike = function (blow, shapes, got, from) {
    const hurt = strike0.call(this, blow, shapes, got, from);
    if (hurt && this.red) {
      if (blow === 'rdebt' && G.run) G.run.debtPaid = true;
      else if (this.act === 3) { const P = G.player; (this.debt = this.debt || []).push({ x: P.x, y: P.y, t: G.simTime }); if (this.debt.length > DM_RED.debt.most) this.debt.shift(); }
    }
    return hurt;
  };
  VP.light = function () { const o = light0.call(this); if (this.red) o.col = o.col.map((v, i) => Math.round(lerp(v, DM_RED.lamp[i], 0.6))); return o; };
}
// the blood left on the lake, drawn under everything
{
  const g0 = DmFx.prototype.ground;
  DmFx.prototype.ground = function (g) {
    g0.call(this, g);
    const b = this.T && this.T.boss; if (!b || !b.red || !b.debt || !b.debt.length) return;
    const L = PixLayer.begin(g);
    for (const m of b.debt) {
      const [X, Y] = dmScr(m.x, m.y), k = Math.min(1, (G.simTime - m.t) / 0.4), p = 0.75 + 0.25 * Math.sin(G.simTime * 3 + m.x);
      L.oval(X, Y, Math.round(7 * k), Math.max(1, Math.round(4 * k)), dmrrA(DMRR.deep, 0.85 * p));
      L.oval(X, Y, Math.round(4 * k), Math.max(1, Math.round(2 * k)), dmrrA(DMRR.red, 0.8 * p));
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + m.x; L.dot(Math.round(X + Math.cos(a) * 9 * k), Math.round(Y + Math.sin(a) * 5 * k), dmrrA(DMRR.red, 0.5 * p)); }
    }
    L.end();
  };
}
// a Red Gate's Vorn: more health, harder blows, his own name and moves
{
  const B = BOSSES.demon, place0 = B.place;
  B.place = function (room) {
    const b = place0.call(this, room);
    if (isRed()) { b.red = true; b.maxHp = b.hp = Math.round(DM_FIGHT.hp * RED.bossHp); b.debt = []; }
    return b;
  };
  let lab = B.lab;
  Object.defineProperty(B, 'lab', { get: () => (isRed() ? [...lab, ...Object.keys(DM_RED_MOVES)] : lab), set: v => { lab = v; }, configurable: true });
}
RED_BOSSES.push('demon');
RED_FEATS.push({ id: 'rVorn', boss: 'demon', name: 'Owed Nothing', title: 'The Debtless', desc: 'Beat Red Vorn without once being caught when he calls in your blood' });
RED_EARNED.demon = run => !run.debtPaid;
