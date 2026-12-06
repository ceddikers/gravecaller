'use strict';
// Gilded memories (the user, 2026-12-05: "rarer memories ... could be cool"). Now and then one memory in an offer is
// GILDED: the same memory with its numbers half as strong again, in a gold frame. If he already holds a memory that can
// be gilded, the gilded card may be that one instead: taking it makes the one he has stronger. Once a run's memory is
// gilded it stays so until he comes home.
//
// How each memory's numbers grow (GILD_OF): x more (times k), b a multiplier's bonus (1.25 -> 1.375), c a cut made
// deeper (0.7 -> 0.55), d sooner (divided by k), i one more, or a number put in its place. A memory with no entry is
// never gilded (it has no number to raise). Its words come from its numbers, so a gilded card says what it does.
// The run keeps run.gild (the gilded ones he holds) and run.gildCards (gilded cards on offer).

const GILD = { chance: 0.15, red: 0.25, k: 1.5 };
const GILD_OF = {
  kindling: { k: 'x', life: 'x' }, grip: { mult: 'x' }, first: { calm: 'd' }, flask: { mult: 'x', stagger: 'x' },
  debt: { k: 'x' }, twin: { k: 'x' }, orders: { most: 'x' }, hours: { every: 'd' },
  rend: { k: 'x', stagger: 'x' }, wind: { mp: 'x' }, whet: { per: 'x' }, razor: { mult: 'x' }, quake: { k: 'x' },
  exec: { k: 'b' }, stun: { k: 'b' }, keen: { k: 'x' }, lucky: { crit: 'x' }, spark: { mp: 'x' }, harvest: { heal: 'x' },
  pyre: { k: 'x' }, spoils: { mp: 'x' }, frenzy: { per: 'x' }, spite: { k: 'x', cd: 'd' }, iron: { cd: 'd' }, focus: { mp: 'x' },
  surge: { k: 'b' }, conduit: { heal: 'x' }, stand: { k: 'b' }, pride: { k: 'b' }, giant: { k: 'b' }, breaker: { k: 'b' },
  rally: { heal: 'x' }, dose: { heal: 0.8 }, rush: { k: 'b' },
  lungs: { n: 'i' }, quick: { k: 'c', mp: 'x' }, after: { k: 'x' }, momentum: { per: 'x' }, falter: { k: 'c' }, beat: { k: 'b' },
  flurry: { per: 'x' }, cuts: { k: 'x' }, siphon: { mp: 'x', fin: 'x' }, crack: { k: 'b', part: 'b' }, reply: { k: 'b' },
  doom: { k: 'x' }, well: { k: 'x' }, braced: { k: 'c' }, edge: { k: 'b' }, grudge: { k: 'b' },
  shard: { mp: 'x' }, glass: { k: 'b' }, reaper: { k: 'b' }, reprieve: { n: 'i' }, nomoon: { time: 'x' },
};
const GILD_WHOLE = ['mp', 'most', 'stagger', 'reach', 'n', 'every', 'fin'];   // (these stay whole numbers)
const MEM_BASE = {};

const Gild = {
  key: null,
  has(id) { return !!(G.run && G.run.gild && G.run.gild.includes(id)); },
  card(id) { return !!(G.run && G.run.gildCards && G.run.gildCards.includes(id)); },
  can(id) { return !!GILD_OF[id] && !!MEM[id]; },

  // one number, gilded
  raise(f, v, rule) {
    const k = GILD.k;
    let out = typeof rule === 'number' ? rule : rule === 'x' ? v * k : rule === 'b' ? 1 + (v - 1) * k : rule === 'c' ? 1 - (1 - v) * k : rule === 'd' ? v / k : rule === 'i' ? v + 1 : v;
    if (GILD_WHOLE.includes(f)) out = Math.max(rule === 'd' ? 1 : Math.round(v) + (rule === 'x' ? 1 : 0), Math.round(out));
    return Math.round(out * 1000) / 1000;
  },
  // MEM's numbers for these gilded, every other memory's as written
  apply(ids) {
    for (const id in GILD_OF) {
      if (!MEM[id]) continue;
      if (!MEM_BASE[id]) MEM_BASE[id] = { ...MEM[id] };
      Object.assign(MEM[id], MEM_BASE[id]);
      if (ids.includes(id)) for (const f in GILD_OF[id]) if (typeof MEM_BASE[id][f] === 'number') MEM[id][f] = this.raise(f, MEM_BASE[id][f], GILD_OF[id][f]);
    }
  },
  // every frame: if what is gilded has changed (a pick, a new run, home), the numbers follow
  sync() {
    const ids = G.state === 'run' && G.run && G.run.gild ? G.run.gild : [], key = ids.join();
    if (key === this.key) return;
    this.key = key;
    this.apply(ids);
    if (G.player && G.state === 'run' && G.player.recalc) G.player.recalc();
  },
  // what fn() gives with this one gilded too (a card's words before it is taken)
  preview(id, fn) {
    const now = G.run && G.run.gild ? G.run.gild : [];
    this.apply([...now, id]);
    try { return fn(); } finally { this.apply(now); }
  },

  // An offer has been dealt: now and then one card is gilded. A memory he holds may be the one, to be made stronger.
  roll(out, many) {
    const run = G.run, gilded = run.gild || [];
    if (Math.random() >= (run.red ? GILD.red : GILD.chance)) return out;
    const fresh = out.filter(id => this.can(id));
    const held = run.mems.filter(id => this.can(id) && !gilded.includes(id) && !out.slice(0, -1).some(o => MEMS[o].on === MEMS[id].on));
    let id = null;
    if (held.length && (!fresh.length || Math.random() < 0.5)) { id = pick(held); if (out.length >= many) out = [...out.slice(0, -1), id]; else out = [...out, id]; }
    else if (fresh.length) id = pick(fresh);
    if (id) run.gildCards = [...(run.gildCards || []).filter(q => q !== id), id];
    return out;
  },
  // He has taken a gilded card
  take(id) {
    const run = G.run;
    run.gildCards = (run.gildCards || []).filter(q => q !== id);
    if (!(run.gild || []).includes(id)) run.gild = [...(run.gild || []), id];
    this.sync();
  },
};
