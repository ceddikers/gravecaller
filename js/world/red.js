'use strict';
// Red Gates (docs/plan/09-home-runs-red-gates.md, part B). A cleared gate reopened one rank up: one floor (the gate's
// third), sealed, then its boss with more health, harder blows and moves of his own. What each boss gains is in his own
// red file (boss/ashfang-red.js, boss/bell-red.js), and in docs/plan/SPOILERS-red-gates.md. Only a Red kill can raise a
// Marshal (data/data.js).

// foeHp, foeDmg: the floor's enemies, a rank up. bossHp, bossDmg: the boss. pay: XP and salt.
// mark: how much more health a hall's marked enemy has than its kind (at least least)
// tries: how many times he may fall to the Red boss before the gate throws him out (the user's choice, 2026-12-05)
const RED = { foeHp: 1.6, foeDmg: 1.3, bossHp: 1.35, bossDmg: 1.2, pay: 1.5, mark: 3.2, least: 420, col: '#ff3a4a', tries: 3 };
// The bosses that have one so far
const RED_BOSSES = ['ashfang', 'bell', 'matron', 'vael', 'thole', 'twins'];
// What rank each gate is: E 0, D 1, C 2. Its Red Gate opens a rank above.
const gateRank = id => (GATES[id].rank[0] === 'E' ? 0 : GATES[id].rank[0] === 'D' ? 1 : 2);
const redOpen = (s, id) => !!GATES[id] && RED_BOSSES.includes(GATES[id].boss) && gateOpen(s, id) && BOSSES[GATES[id].boss].record(s).clears > 0 && s.rank >= gateRank(id) + 1;
const isRed = () => !!(G.run && G.run.red);
// Its own records, beside the normal ones
const redRecord = (s, type) => ((s.bosses[type] || {}).red) || { clears: 0, best: null };
function redWon(s, type, time) {
  const r = redRecord(s, type), b = s.bosses[type] = s.bosses[type] || {};
  b.red = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best };
}

// One more feat for each Red boss, its own, and the title that comes with it. (Kept apart from FEATS, so a boss's
// five feats still master it.)
const RED_FEATS = [
  { id: 'rAsh', boss: 'ashfang', name: 'Only One Alpha', title: 'Alphabane', desc: 'In the Red Kennel, kill the second alpha, then Ashfang' },
  { id: 'rBell', boss: 'bell', name: 'Unrung', title: 'The Unrung', desc: 'Beat the Red Bell Warden with none of his choir left standing' },
  { id: 'rMat', boss: 'matron', name: 'Nothing Left Standing', title: 'The Unspun', desc: 'In the Red Hollow, cut down what Matron Silk leaves behind, then her' },
  { id: 'rThole', boss: 'thole', name: 'All Four Kept', title: 'The Watchkeeper', desc: 'Beat Red Thole with all four slabs of his hall whole' },
  { id: 'rVael', boss: 'vael', name: 'Unsworn', title: 'The Unsworn', desc: 'Break Red Vael\'s vow before it falls, and beat him' },
  { id: 'rTwins', boss: 'twins', name: 'Never Hanged', title: 'The Unhanged', desc: 'Beat Red Hale and Hollow without once being caught by a hook, a noose or a grab' },
];
const RED_EARNED = {
  ashfang: run => !!run.twinKilled,
  bell: run => !!run.choirRose && !run.choirLeft,   // (set as he falls: boss/bell-red.js)
  matron: run => !!run.skinCut,                     // (boss/matron-red.js)
  vael: run => !!run.vowBroken,
  twins: run => !run.twCaught,                      // (boss/twins-red.js)
  thole: run => !run.slabBroken,                    // (boss/thole-red.js)                     // (boss/vael.js, as the vow breaks)
};

const RedGate = {
  // From the hub: a Red run of the chosen gate
  start() { G.redStart = true; startRun(); },

  // The hall packs: in a Red Gate, the first to come up in every hall has a marked one, the strongest of it
  marked(k, members) {
    if (!isRed() || !members.length) return;
    const r = G.room, q = r.places[k.place];
    if (q.job !== 'hall' || q.redMark || k !== q.packs[0]) return;
    q.redMark = true;
    const road = roadNow(), e = members.reduce((a, w) => (mobDef(w.type).hp > mobDef(a.type).hp ? w : a), members[0]);
    const names = road.marked.flatMap(m => m[2]), kMult = Math.max(RED.mark, RED.least / Math.max(1, e.def.hp));
    makeMarked(e, kMult, pick(names), G.onlyTrait || pick(road.traits));
    e.hp = e.maxHp = Math.round(e.maxHp * RED.foeHp);   // (the floor's own numbers are a rank up)
    e.redMark = true;
    e.cry('tell'); Sfx.play('marked');
    FX.ring(e.x, e.y, 20, 260, e.mark, 0.8, 12);
  },
  // Every frame: the marked ones' traits, and the Marshals' crowns
  step(dt) {
    if (G.state !== 'run') return;
    if (isRed()) for (const e of G.enemies) if (e.redMark && !e.dead) markedTick(e, dt);
    for (const a of G.allies) if (a.grade >= 4 && !a.dead && !a.hidden && Math.random() < dt * 10) {
      // a Marshal wears a crown of black flame
      const h = a.isBoss ? 80 : 18 + (a.def ? a.def.s : 1) * 22;
      FX.flame(a.x + rand(-1, 1) * a.r * 0.5, a.y + rand(-4, 4), { z: h, h: 14 + rand(0, 10), w: 4.5, life: 0.42, rise: 40 });
    }
  },
  // drawn over the world: the marked ones' marks
  over(ctx) { if (isRed()) for (const e of G.enemies) if (e.redMark && !e.dead && !e.hidden) drawMark(ctx, e); },

  // The light shifts toward red and black
  amb(a) { return isRed() && G.state === 'run' ? [a[0] * 0.97 + 0.03, a[1] * 0.68, a[2] * 0.74] : a; },
  torch(col) { return isRed() && G.state === 'run' && col ? mixRGB(col, [255, 64, 60], 0.32) : col; },

  // Three tries at a Red boss. Falls on the floor cost nothing; only the boss counts them.
  triesLeft() { return isRed() ? Math.max(0, RED.tries - (G.run.redFalls || 0)) : Infinity; },
  // He has fallen to the Red boss: one try spent. The last one ends the run here, and nothing of it waits for him.
  fell() {
    if (!isRed() || G.trial || G.lab || !G.room || !G.room.def.boss) return;
    G.run.redFalls = (G.run.redFalls || 0) + 1;
    G.toast = null;   // (the death screen says how many are left)
    if (this.triesLeft() <= 0) Run.clear(); else Run.sync(), writeSave();
  },
  // As he walks in: which try this is
  enter() {
    if (!isRed() || G.trial || G.lab) return;
    const n = (G.run.redFalls || 0) + 1;
    G.toast = { text: n >= RED.tries ? 'LAST TRY. FALL AGAIN AND THE GATE THROWS YOU OUT' : `TRY ${n} OF ${RED.tries}. FALL ${RED.tries} TIMES AND THE GATE THROWS YOU OUT`, t: 4.5 };
  },

  // What he gathers is held until the boss dies, and lost if he leaves.
  holds() { return isRed() && !G.trial && !G.lab; },
  // the boss is dead: it is his now
  payOut(s) {
    for (const [id, n] of Object.entries(G.run.mats || {})) if (n > 0) addMat(s, id, n);
  },
  held() { return Object.entries(G.run.mats || {}).filter(([, n]) => n > 0); },

  // A Red boss's feat and title, if earned. Returns the feats won.
  feats(s, type, run) {
    const out = [];
    for (const f of RED_FEATS) {
      if (f.boss !== type || s.feats[f.id] || !RED_EARNED[type] || !RED_EARNED[type](run)) continue;
      s.feats[f.id] = true; s.points += FEAT_REWARD;
      s.titles = s.titles || [];
      if (!s.titles.includes(f.title)) s.titles.push(f.title);
      out.push(f);
    }
    return out;
  },
};

// The traits of a marked one, every frame (also what a Hunt room's does: world/goals.js)
function markedTick(e, dt) {
  const m = e.marked, hp = e.hp / e.maxHp, road = roadNow();
  m.steadyT -= dt;
  if (e.state === 'chase') e.wait -= dt * MARK.haste;
  if (m.trait === 'blood' && hp < 0.5 && e.buffT < 1e6) {
    e.buffT = 1e9;
    Sfx.play('marked'); FX.ring(e.x, e.y, 20, 220, e.mark, 0.7, 12); Cam.shake(10, 0.4);
  }
  if (m.trait === 'ember') {
    if (e.state === 'recover' && ['lunge', 'act', 'strike'].includes(m.was)) G.hazards.push({ x: e.x, y: e.y, r: MARK.fire, life: MARK.fireFor, tick: 0.5 });
    m.was = e.state;
  }
  if (m.trait === 'pack' && m.calls < MARK.calls.length && hp < MARK.calls[m.calls]) {
    m.calls++;
    Sfx.play('marked'); FX.ring(e.x, e.y, 20, 320, e.mark, 0.8, 10);
    for (let i = 0; i < 2 && G.enemies.length < HORDE.out; i++) bringIn(road.brood[0], e, 150);
  }
  if (m.trait === 'ward' && !m.ward && (m.wardT -= dt) <= 0) { m.ward = 1; Sfx.play('sealOn', 1); FX.ring(e.x, e.y, 120, 40, '#7fd8ff', 0.4, 6); }
}
