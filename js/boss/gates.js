'use strict';
// The gates, and what is different about each boss outside its own fight: how its room is set up,
// its names, feats, records, part of Dominance and lab moves. Adding a boss means adding it here.

const HALL_ROOMS = [
  { W: 1400, H: 1300, art: 'vigil', waves: [[['oathblade', 2]], [['oathblade', 2], ['oathlance', 1]]] },
  { W: 1400, H: 1300, art: 'vigil', waves: [[['oathblade', 2], ['oathlance', 1]], [['oathblade', 2], ['oathlance', 2]]] },
  { W: 1600, H: 1500, art: 'hall', boss: 'vael' },
];

const GATES = {
  kennel: { name: 'Ashen Kennel', rank: 'E-RANK GATE', boss: 'ashfang', rooms: ROOMS },
  hall: { name: 'Hall of Broken Oaths', rank: 'D-RANK GATE', boss: 'vael', rooms: HALL_ROOMS, open: s => s.clears > 0, how: 'Defeat Ashfang to open it', level: 9, glow: '#e0a848' },
};
const gateOpen = (s, id) => !GATES[id].open || GATES[id].open(s);
const gateNow = () => GATES[G.gate] || GATES.kennel;
const bossOf = def => (def.boss === true ? 'ashfang' : def.boss);

const BOSSES = {
  ashfang: {
    name: 'Ashfang', title: 'THE KENNEL ALPHA', bar: 'ASHFANG, THE KENNEL ALPHA', size: 66,
    tones: ['#ff5a28', '#ffb48a', '#2a0808', '#ff9a6a'],
    act2: ['#ffb070', '#ff7a2a'],
    xp: 300, par: [150, 210], role: 'VANGUARD', him: 'him',
    trick: run => ['Kennel breaker', Math.min(Math.round((run.cages || 0) * 3.4), 10)],
    earned: run => ({ nopot: run.potions === 0, fast: run.time < 150, parts: (run.parts || 0) >= 3, nohit: run.hits === 0, cages: (run.cages || 0) >= 3 }),
    record: s => ({ clears: s.clears, best: s.bestTime }),
    won(s, time) { s.clears++; if (s.bestTime === null || time < s.bestTime) s.bestTime = time; },
    // he broke out of the far middle cage; the carcass lies below it
    place(room) {
      setupPit(room);
      const bent = room.cages[2], below = pitPoint(bent.ang, 210);
      room.carcass = new Carcass(below.x + 50, below.y + 20, 0.4);
      return new Ashfang(below.x - 20, below.y - 30);
    },
    rise(b) { Sfx.play('roar'); Sfx.play('howl'); },
    lab: ['snap', 'pounce', 'pounce3', 'charge', 'charge5', 'lunge', 'call', 'call2'],
    labAct(b, a) { if (a === 3) { G.room.torches.forEach(t => { t.out = true; }); Stage.darken(0.82); } },
    labCheck: ['FEEDING CHECK', b => { if (b.act === 1) { b.queue = []; b.go('feedGo'); } }],
  },
  vael: {
    name: 'Vael', title: 'THE OATHLESS', bar: 'VAEL, THE OATHLESS', size: 66,
    tones: ['#e8b860', '#fff0c4', '#120c08', '#f0d498'],
    act2: ['#ffe0a0', '#e0a040'],
    xp: 900, par: [240, 330], role: 'STRIKER',
    trick: run => ['Never read', Math.max(0, 10 - 4 * (run.read || 0))],
    earned: run => ({ vNopot: run.potions === 0, vFast: run.time < 240, vParts: (run.parts || 0) >= 3, vRead: !run.read, vClash: run.clash === 3 }),
    record: s => ({ clears: (s.bosses.vael || {}).clears || 0, best: (s.bosses.vael || {}).best || null }),
    won(s, time) { const r = this.record(s); s.bosses.vael = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
    // he kneels in the middle of his hall, among every sword that was ever sworn there
    place(room) {
      setupHall(room);
      return new Vael(PIT.cx, PIT.cy - 120);
    },
    rise() { Sfx.play('vaelHorn'); Sfx.play('oathLit', 7); },
    lab: ['chain1', 'chain2', 'chain3', 'chain4', 'chain5', 'guard', 'draw3', 'draw5', 'sink', 'fan', 'fan3', 'wave', 'waveX'],
    labAct(b, a) { b.two = a === 3; Stage.darken([0.06, 0.26, 0.54][a - 1]); },
    labCheck: ['VOW', b => { b.queue = []; b.go('vowGo'); }],
  },
};
const bossInfo = () => BOSSES[G.boss ? G.boss.type : gateNow().boss];

// Vael's hall: candles round the wall, and broken swords standing in the floor near its edge.
function setupHall(room) {
  room.cages = []; room.torches = [];
  for (const a of [-1.2, -0.72, 0.72, 1.2]) room.torches.push(pitTorch(PIT_BACK + a));
  for (const a of [-2.5, -1.85, 1.85, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
  const rnd = seeded(31);
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * TAU + (rnd() - 0.5) * 0.2, p = pitPoint(a, 34 + rnd() * 86);
    if (Math.abs(angDiff(a, PIT_BACK)) < 0.2) continue;
    room.things.push(new OathSword(p.x, p.y, { keep: true, up: 0.8 + rnd() * 0.2 }));
  }
}
