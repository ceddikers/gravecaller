'use strict';
// What breaks on the Archmage (docs/plan/18 section 6; the user, 2026-12-07: "part break can be a cosmetic again"):
//   the book   act 1: the great tome chained at his left hip. Broken, it bursts into loose pages and is gone from him;
//              Page Storm and Bound Page throw fewer pages. The first time, the hunter keeps some of them: LOOSE PAGES,
//              worn on his back (three pages turning slowly behind his shoulders).
//   the crown  act 2: the ring of the stone's shards behind his head. Broken, four of its shards are gone for good, and
//              its volleys throw fewer.
// Aimed like every boss's parts (boss/parts.js): the hunter on the part's side, the cursor on it.

const MG_PARTS = { book: 0.05, crown: 0.055 };
Object.assign(Archmage.prototype, {
  partFor() { return this.act === 1 ? 'book' : 'crown'; },
  partHidden(name) { return (name === 'book') !== (this.act === 1) && !this.parts[name].broken; },
  partAt(name) {
    const B = this.body, J = this.rig.J;
    if (name === 'book' && J.O && J.mS) return { x: J.O.x - J.mS.x * 12 * AU, y: J.O.y - J.mS.y * 12 * AU, u: Math.max(10, J.O.u - 4 * AU), r: 40 };
    if (name === 'crown' && B.form === 3) { const h = B.heart(); return { x: h.x, y: h.y, u: h.u + 46 * AU, r: 46 }; }
    return { x: this.x, y: this.y, u: 80, r: 30 };
  },
  breakPart(name) {
    const part = this.parts[name], at = this.partAt(name), B = this.body, f = B.fx;
    part.broken = true; part.hp = 0;
    G.run.parts = (G.run.parts || 0) + 1;
    G.player.gainAuth(AUTH.part);
    Sfx.play('break'); feel(5, this);
    if (name === 'book') {
      Sfx.play('mgPages'); Sfx.play('mgTear');
      for (let i = 0; i < 30; i++) f.page(at.x, at.y, at.u, at.x + rand(-140, 140), at.y + rand(-110, 110), rand(0, 30), rand(0.5, 1.1), i * 0.01);
      f.flash(at, 200, 0.8, 0.4); FX.bitBurst(at.x, at.y, at.u, 20, { speed: 300, up: 260, life: 0.8, cols: ['#e2dac6', '#a89a80', '#3a2a20'] });
      if (!G.trial && !G.lab && !G.watch) Backs.give('pages');
    } else {
      Sfx.play('mgShatter'); Sfx.play('mgShard');
      for (let i = 0; i < 4; i++) f.shard({ x: at.x + rand(-30, 30), y: at.y + rand(-10, 10), u: at.u }, rand(5, 8), 1.4);
      f.flash(at, 260, 1, 0.4, 4); f.shatter(at, 20, 1.3);
    }
  },
});
// (each fight starts with both whole)
{
  const place = BOSSES.mage.place;
  BOSSES.mage.place = function (room) {
    const b = place.call(this, room);
    b.parts = bossParts(Object.fromEntries(Object.entries(MG_PARTS).map(([k, v]) => [k, v * b.maxHp])));
    return b;
  };
}
// blows on him wear the aimed part down (not while he can't be hurt)
{
  const take = Archmage.prototype.takeHit;
  Archmage.prototype.takeHit = function (dmg, src, opts = {}) {
    const r = take.call(this, dmg, src, opts);
    if (r === 'hit' && src === G.player && this.parts && this.state !== 'mech') chipPart(this, this.partFor(G.player), dmg * partShare(this), opts.echo);
    return r;
  };
}
// what's broken shows on him: no book at his hip, four shards gone from the crown
{
  const P = MgBody.prototype, update = P.update;
  P.update = function (dt) {
    update.call(this, dt);
    const b = this.boss; if (!b || !b.parts) return;
    if (b.parts.book.broken) this.m.nobook = true;
    if (b.parts.crown.broken && this.form === 3) this.m.lost = Math.max(this.m.lost || 0, 4);
  };
}

// ---------------------------------------------------------------- LOOSE PAGES, worn on his back
const PAGE_R = (() => { const R = (d, m, l, h, sep) => ({ d: PK(d), m: PK(m), l: PK(l), h: PK(h), sep: PK(sep), rgb: hexRGB(m) }); return {
  page: R('#6a5e4e', '#b8ac94', '#d8ceb6', '#eee6d2', '#4a3e34'), far: R('#4a4034', '#8a7e6a', '#aca08a', '#c8bea8', '#3a3028'),
}; })();
// three pages drift round behind his shoulders, turning slowly, each on its own bob; ink lines on them
function gearPages(P, B, Q, f, front, toViewer, away) {
  if (P.back !== 'pages' || front !== away) return;
  const now = G.time;
  for (let i = 0; i < 3; i++) {
    const a = now * 0.5 + i * TAU / 3, bob = Math.sin(now * 1.3 + i * 2) * 1.6, back = -5 - Math.cos(a) * 2.2, side = Math.sin(a) * 9, up = 16 + i * 2.6 + bob;
    const turn = now * 0.8 + i, w = 2.8 * Math.abs(Math.cos(turn)) + 0.7, h = 3.8, tilt = Math.sin(now * 0.9 + i) * 0.6;
    const at = (x, y) => Q(B.p(back + tilt * y * 0.3, side + x * w, up + y * h));
    const R = Math.cos(a) > 0 && !away ? PAGE_R.far : PAGE_R.page;
    prPart(); prPoly([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], R, 0.2);
    if (w > 1.4) for (const y of [-0.4, 0.1, 0.6]) prLine(at(-0.6, y), at(0.5, y), R.sep, true);
  }
}
// (the backs, their icons and the wings' drawing load later than the bosses: world/roll.js)
window.addEventListener('load', () => {
  // the bestiary: after Vorn, his moves under their own names
  if (typeof BOSS_ORDER !== 'undefined' && !BOSS_ORDER.includes('mage')) BOSS_ORDER.push('mage');
  if (typeof WATCH_NAMES !== 'undefined') WATCH_NAMES.mage = Object.fromEntries(BOSSES.mage.lab.filter(id => MG_ACTS[id] && MG_ACTS[id].name).map(id => [id, MG_ACTS[id].name]));
  BACKS.pages = { name: 'LOOSE PAGES', why: "From the Archmage's book, torn apart after you broke it." };
  const gw = gearWings; gearWings = function (...a) { gw(...a); gearPages(...a); };
  const icon = drawBackIcon;
  drawBackIcon = function (cx, cy, id) {
    if (id !== 'pages') return icon(cx, cy, id);
    box(cx - 8, cy - 6, 6, 8, '#d8ceb6'); box(cx - 7, cy - 4, 4, 1, '#6a5e4e'); box(cx - 7, cy - 2, 3, 1, '#6a5e4e');
    box(cx - 1, cy - 4, 6, 8, '#eee6d2'); box(cx, cy - 2, 4, 1, '#6a5e4e'); box(cx, cy, 4, 1, '#6a5e4e');
    box(cx + 4, cy - 8, 5, 6, '#b8ac94');
  };
});

// ---------------------------------------------------------------- his five challenges
FEATS.push(
  { id: 'mgNopot', boss: 'mage', name: 'Closed Book', desc: 'Defeat the Archmage without using a potion' },
  { id: 'mgFast', boss: 'mage', name: 'Speed Reader', desc: 'Defeat the Archmage in under 6:20' },
  { id: 'mgParts', boss: 'mage', name: 'Torn and Shattered', desc: 'Break his book and his crown in one fight' },
  { id: 'mgFree', boss: 'mage', name: 'Never Bound', desc: 'Defeat the Archmage without once being wrapped' },
  { id: 'mgNohit', boss: 'mage', name: 'Untouched', desc: 'Defeat the Archmage without being hit' },
);
BOSSES.mage.earned = run => ({
  mgNopot: run.potions === 0, mgFast: run.time < 380, mgNohit: run.hits === 0, mgFree: !run.bound,
  mgParts: !!(G.boss && G.boss.parts && G.boss.parts.book.broken && G.boss.parts.crown.broken),
});

// ---------------------------------------------------------------- greed: still hitting him as a move ends gets an answer
// (act 1: the ice shield bursts round him, or the staff sweeps; act 2: he whirls, or shatters the floor round him)
const MG_GREED = [['aegis1', 'sweep1'], ['whirl2', 'shatter2']];
{
  const end = Archmage.prototype.endMove;
  Archmage.prototype.endMove = function (fast = false) {
    if (!fast && this.state === 'move' && this.move && !this.queue.length && greedy(this, MG_GREED[this.act - 1], false, '#9fd0ff')) return end.call(this, true);
    return end.call(this, fast);
  };
}
