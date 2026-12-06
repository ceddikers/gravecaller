'use strict';
// The gates, and what is different about each boss outside its own fight: how its room is set up,
// its names, feats, records, part of Dominance, its chance to rise (will) and lab moves. Adding a boss means adding it here.

// The road to each is explained in world/layouts.js.
const HALL_ROOMS = [
  { art: 'vigil', xp: 184, picks: ['yard', 'columns'], mixes: [
    [[['oathblade', 2]], [['oathblade', 2]]],
    [[['oathblade', 1], ['oathlance', 1]], [['oathblade', 2]]],
    [[['stormling', 2]], [['oathblade', 2]]],
    [[['warden', 1]], [['oathblade', 2]]],
  ] },
  { art: 'vigil', xp: 196, picks: ['columns', 'broken', 'cross', 'yard'], mixes: [
    [[['oathblade', 1], ['oathlance', 1]], [['oathblade', 2]]],
    [[['oathlance', 1]], [['oathblade', 2], ['oathlance', 1]]],
    [[['stormling', 2]], [['oathblade', 1], ['oathlance', 1]]],
    [[['warden', 1]], [['oathblade', 1], ['oathlance', 1]]],
  ] },
  { art: 'vigil', xp: 220, picks: ['cross', 'broken', 'yard', 'columns'], mixes: [
    [[['oathblade', 1], ['oathlance', 1]], [['oathlance', 2]]],
    [[['warden', 1], ['oathblade', 1]], [['oathblade', 1], ['oathlance', 1]]],
    [[['stormling', 2], ['oathblade', 1]], [['oathblade', 1], ['oathlance', 1]]],
    [[['golem', 1]], [['oathblade', 1], ['oathlance', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'hall', boss: 'vael' },
];

const CHAPEL_ROOMS = [
  { art: 'cloister', water: true, xp: 100, picks: ['yard', 'columns'], mixes: [
    [[['thrall', 2]], [['thrall', 2]]],
    [[['thrall', 2]], [['thrall', 1], ['acolyte', 1]]],
    [[['spiderling', 5]], [['thrall', 2]]],
    [[['eel', 1]], [['thrall', 2]]],
  ] },
  { art: 'cloister', water: true, xp: 103, picks: ['columns', 'pens', 'run', 'yard'], mixes: [
    [[['thrall', 2]], [['thrall', 1], ['acolyte', 1]]],
    [[['thrall', 1], ['acolyte', 1]], [['thrall', 2]]],
    [[['thrall', 1], ['eel', 1]], [['thrall', 1], ['acolyte', 1]]],
    [[['spiderling', 5]], [['thrall', 1], ['toller', 1]]],
  ] },
  { art: 'cloister', water: true, xp: 142, picks: ['pens', 'yard', 'run', 'columns'], mixes: [
    [[['thrall', 1], ['toller', 1]], [['thrall', 1], ['acolyte', 1], ['toller', 1]]],
    [[['thrall', 2], ['toller', 1]], [['acolyte', 1], ['toller', 1]]],
    [[['eel', 1], ['acolyte', 1]], [['thrall', 1], ['toller', 1]]],
    [[['spiderling', 4], ['acolyte', 1]], [['thrall', 1], ['toller', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'nave', water: true, boss: 'bell' },
];

// Two holes in the floor of some of these rooms, and webs in all of them.
const SILK_ROOMS = [
  { art: 'burrow', web: 4, xp: 128, picks: ['yard', 'columns'], mixes: [
    [[['spiderling', 5]], [['leaper', 1], ['spiderling', 3]]],
    [[['spiderling', 4], ['weaver', 1]], [['spiderling', 5]]],
    [[['leaper', 1]], [['weaver', 1], ['spiderling', 3]]],
    [[['thrall', 2]], [['weaver', 1], ['toller', 1], ['thrall', 1]]],
  ] },
  { art: 'burrow', web: 5, xp: 140, picks: ['columns', 'run', 'bridges', 'yard', 'broken'], mixes: [
    [[['weaver', 1], ['spiderling', 3]], [['leaper', 1], ['weaver', 1]]],
    [[['leaper', 2]], [['weaver', 1], ['spiderling', 4]]],
    [[['spiderling', 6]], [['weaver', 2]]],
    [[['thrall', 2], ['weaver', 1]], [['leaper', 1], ['spiderling', 3]]],
  ] },
  { art: 'burrow', web: 6, xp: 176, picks: ['broken', 'columns', 'run', 'cross', 'yard'], mixes: [
    [[['leaper', 1], ['weaver', 1]], [['leaper', 1], ['weaver', 1], ['spiderling', 3]]],
    [[['weaver', 2], ['spiderling', 3]], [['leaper', 2], ['spiderling', 2]]],
    [[['spiderling', 6], ['weaver', 1]], [['leaper', 2], ['weaver', 1]]],
    [[['thrall', 2], ['toller', 1]], [['leaper', 2], ['weaver', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'larder', web: 0, boss: 'matron' },
];

// Down to the watch hall. Bearers come in twos, so there is always somebody to throw to.
const STAIR_ROOMS = [
  { art: 'stair', xp: 214, picks: ['yard', 'columns'], mixes: [
    [[['watchman', 2]], [['bearer', 2]]],
    [[['watchman', 2]], [['clutch', 1], ['watchman', 1]]],
    [[['watchman', 1], ['clutch', 1]], [['watchman', 2]]],
    [[['thrall', 2]], [['watchman', 1], ['bearer', 1]]],
  ] },
  { art: 'stair', xp: 228, picks: ['columns', 'run', 'broken', 'yard'], mixes: [
    [[['watchman', 2]], [['bearer', 2], ['watchman', 1]]],
    [[['clutch', 2]], [['watchman', 2], ['bearer', 1]]],
    [[['bearer', 2]], [['watchman', 1], ['clutch', 1]]],
    [[['oathblade', 2]], [['watchman', 1], ['clutch', 1]]],
  ] },
  { art: 'stair', xp: 256, picks: ['cross', 'broken', 'columns', 'yard'], mixes: [
    [[['bearer', 2], ['watchman', 1]], [['clutch', 1], ['watchman', 2]]],
    [[['clutch', 2], ['watchman', 1]], [['bearer', 2], ['watchman', 1]]],
    [[['watchman', 2], ['bearer', 1]], [['bearer', 2], ['clutch', 1]]],
    [[['warden', 1]], [['bearer', 2], ['watchman', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'watch', boss: 'thole' },
];

// The cloisters round her garden. Nobody sweeps them. C rank starts here, so it brings the best of what came before.
// (C-rank roads pay 30% more than their enemies alone would, so that late levels come at about the pace of D rank.)
const GARDEN_ROOMS = [
  { art: 'blossom', xp: 341, picks: ['yard', 'columns'], mixes: [
    [[['oathblade', 2], ['weaver', 1]], [['watchman', 2], ['oathlance', 1]]],
    [[['leaper', 2], ['spiderling', 2]], [['oathlance', 2], ['weaver', 1]]],
    [[['watchman', 2], ['stormling', 1]], [['oathblade', 2], ['clutch', 1]]],
    [[['warden', 1], ['weaver', 1]], [['oathblade', 2], ['oathlance', 1]]],
  ] },
  { art: 'blossom', xp: 361, picks: ['columns', 'cross', 'run', 'yard'], mixes: [
    [[['oathlance', 2], ['weaver', 1]], [['leaper', 1], ['oathblade', 2]]],
    [[['stormling', 2], ['oathblade', 1]], [['watchman', 2], ['clutch', 1]]],
    [[['bearer', 2], ['weaver', 1]], [['oathlance', 1], ['oathblade', 2]]],
    [[['warden', 1], ['oathblade', 2]], [['leaper', 2], ['weaver', 1]]],
  ] },
  { art: 'blossom', xp: 398, picks: ['cross', 'broken', 'columns', 'yard'], mixes: [
    [[['oathblade', 2], ['oathlance', 1]], [['warden', 1], ['weaver', 1], ['oathblade', 1]]],
    [[['leaper', 2], ['weaver', 1]], [['stormling', 2], ['oathblade', 2]]],
    [[['bearer', 2], ['watchman', 2]], [['clutch', 2], ['oathlance', 1]]],
    [[['golem', 1]], [['oathblade', 2], ['oathlance', 2]]],
  ] },
  { W: 1600, H: 1500, art: 'garden', boss: 'chiyo' },
];

// The drowned way to the grove: black water over the floor, and whatever lives in it. Things that like the wet.
const GROVE_ROOMS = [
  { art: 'mire', water: true, xp: 372, picks: ['yard', 'columns'], mixes: [
    [[['eel', 1], ['thrall', 2]], [['watchman', 2], ['weaver', 1]]],
    [[['leaper', 1], ['spiderling', 3]], [['eel', 1], ['oathblade', 2]]],
    [[['clutch', 1], ['thrall', 2]], [['oathlance', 2], ['weaver', 1]]],
    [[['warden', 1], ['eel', 1]], [['thrall', 2], ['toller', 1]]],
  ] },
  { art: 'mire', water: true, xp: 393, picks: ['columns', 'run', 'pens', 'yard'], mixes: [
    [[['eel', 1], ['weaver', 1]], [['leaper', 1], ['thrall', 2]]],
    [[['watchman', 2], ['clutch', 1]], [['eel', 1], ['acolyte', 1], ['thrall', 1]]],
    [[['spiderling', 5], ['weaver', 1]], [['oathblade', 2], ['eel', 1]]],
    [[['golem', 1]], [['thrall', 2], ['weaver', 1]]],
  ] },
  { art: 'mire', water: true, xp: 434, picks: ['run', 'broken', 'columns', 'yard'], mixes: [
    [[['eel', 2], ['thrall', 1]], [['leaper', 2], ['weaver', 1]]],
    [[['warden', 1], ['weaver', 1], ['thrall', 1]], [['eel', 1], ['clutch', 1], ['watchman', 1]]],
    [[['bearer', 2], ['eel', 1]], [['oathblade', 2], ['oathlance', 1]]],
    [[['leaper', 2], ['spiderling', 3]], [['golem', 1], ['eel', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'grove', boss: 'serpent' },
];
// The cell blocks round the Gallows Yard: pale stone, barred doors, and the yard's old guards still at their posts.
const GALLOWS_ROOMS = [
  { art: 'gallows', xp: 392, picks: ['yard', 'columns', 'pens'], mixes: [
    [[['watchman', 2], ['thrall', 2]], [['oathblade', 2], ['acolyte', 1]]],
    [[['warden', 1], ['thrall', 2]], [['watchman', 2], ['toller', 1]]],
    [[['bearer', 1], ['oathlance', 2]], [['thrall', 3], ['weaver', 1]]],
    [[['oathblade', 2], ['watchman', 1]], [['golem', 1], ['thrall', 1]]],
    [[['hookman', 1], ['watchman', 2]], [['prentice', 2], ['thrall', 1]]],
  ] },
  { art: 'gallows', xp: 414, picks: ['columns', 'run', 'pens', 'yard'], mixes: [
    [[['warden', 1], ['watchman', 2]], [['oathlance', 2], ['acolyte', 1]]],
    [[['bearer', 2], ['thrall', 1]], [['oathblade', 2], ['toller', 1]]],
    [[['watchman', 3], ['weaver', 1]], [['warden', 1], ['oathblade', 1]]],
    [[['golem', 1], ['watchman', 1]], [['thrall', 2], ['acolyte', 1]]],
    [[['warden', 1], ['hookman', 1]], [['prentice', 2], ['watchman', 1]]],
    [[['prentice', 1], ['thrall', 2]], [['hookman', 2], ['oathblade', 1]]],
  ] },
  { art: 'gallows', xp: 456, picks: ['run', 'broken', 'columns', 'yard'], mixes: [
    [[['warden', 2], ['thrall', 1]], [['bearer', 1], ['oathlance', 2]]],
    [[['oathblade', 2], ['toller', 1]], [['watchman', 2], ['golem', 1]]],
    [[['bearer', 2], ['acolyte', 1]], [['warden', 1], ['oathblade', 2]]],
    [[['watchman', 3], ['thrall', 2]], [['golem', 1], ['oathlance', 1]]],
    [[['warden', 1], ['hookman', 2]], [['prentice', 2], ['bearer', 1]]],
    [[['prentice', 2], ['hookman', 1]], [['warden', 1], ['hookman', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'yard', boss: 'twins' },
];
// The black halls before the Moon Hall: tall windows, moonlight across the floor, and the yard's guards gone strange.
const MOON_ROOMS = [
  { art: 'moonway', xp: 452, picks: ['columns', 'yard', 'run'], mixes: [
    [[['oathblade', 2], ['watchman', 2]], [['warden', 1], ['acolyte', 1]]],
    [[['hookman', 1], ['thrall', 2]], [['oathlance', 2], ['weaver', 1]]],
    [[['prentice', 2], ['watchman', 1]], [['bearer', 1], ['oathblade', 1]]],
    [[['golem', 1], ['thrall', 2]], [['leaper', 2], ['toller', 1]]],
  ] },
  { art: 'moonway', xp: 478, picks: ['columns', 'broken', 'run', 'cross'], mixes: [
    [[['warden', 1], ['oathblade', 2]], [['hookman', 2], ['acolyte', 1]]],
    [[['bearer', 2], ['watchman', 1]], [['prentice', 1], ['oathlance', 2]]],
    [[['leaper', 3], ['weaver', 1]], [['golem', 1], ['oathblade', 1]]],
    [[['thrall', 3], ['toller', 1]], [['warden', 1], ['hookman', 1]]],
  ] },
  { art: 'moonway', xp: 520, picks: ['broken', 'columns', 'cross', 'yard'], mixes: [
    [[['warden', 2], ['oathblade', 1]], [['bearer', 1], ['oathlance', 2]]],
    [[['prentice', 2], ['hookman', 1]], [['golem', 1], ['acolyte', 1]]],
    [[['oathblade', 3], ['toller', 1]], [['warden', 1], ['leaper', 2]]],
    [[['bearer', 2], ['weaver', 1]], [['hookman', 2], ['oathblade', 1]]],
  ] },
  { W: 1600, H: 1500, art: 'moon', boss: 'demon' },
];

const GATES = {
  kennel: { name: 'Ashen Kennel', rank: 'E-RANK GATE', boss: 'ashfang', rooms: ROOMS },
  chapel: { name: 'Drowned Chapel', rank: 'D-RANK GATE', boss: 'bell', rooms: CHAPEL_ROOMS, open: s => s.rank > 0, how: 'Pass the D-rank exam to open it', level: 4, glow: '#3cf0c0' },
  silk: { name: 'Silk Hollow', rank: 'D-RANK GATE', boss: 'matron', rooms: SILK_ROOMS, open: s => !!(s.bosses.bell && s.bosses.bell.clears), how: 'Beat the Bell Warden to open it', level: 6, glow: '#ff5c96' },
  // (open to anyone who had already reached it before there were exams)
  hall: { name: 'Hall of Broken Oaths', rank: 'D-RANK GATE', boss: 'vael', rooms: HALL_ROOMS, open: s => s.rank > 0 || !!s.early, how: 'Pass the D-rank exam to open it', level: 7, glow: '#e0a848' },
  stair: { name: 'The Long Stair', rank: 'D-RANK GATE', boss: 'thole', rooms: STAIR_ROOMS, open: s => !!(s.bosses.vael && s.bosses.vael.clears), how: 'Beat Vael to open it', level: 9, glow: '#8fd024' },
  garden: { name: 'The Unswept Garden', rank: 'C-RANK GATE', boss: 'chiyo', rooms: GARDEN_ROOMS, open: s => s.rank > 1, how: 'Earn the C-rank promotion to open it', level: 12, glow: '#ff8fb4' },
  grove: { name: 'The Drowned Grove', rank: 'C-RANK GATE', boss: 'serpent', rooms: GROVE_ROOMS, open: s => !!(s.bosses.chiyo && s.bosses.chiyo.clears), how: 'Beat Chiyo to open it', level: 14, glow: '#b8e03c' },
  gallows: { name: 'The Gallows Yard', rank: 'C-RANK GATE', boss: 'twins', rooms: GALLOWS_ROOMS, open: s => !!(s.bosses.serpent && s.bosses.serpent.clears), how: 'Beat the Living Sheath to open it', level: 16, glow: '#e9e2d4' },
  moon: { name: 'The Moon Hall', rank: 'C-RANK GATE', boss: 'demon', rooms: MOON_ROOMS, open: s => !!(s.bosses.twins && s.bosses.twins.clears), how: 'Beat Hale and Hollow to open it', level: 18, glow: '#ff3a4a' },
};
const gateOpen = (s, id) => !GATES[id].open || GATES[id].open(s);
const gateNow = () => GATES[G.gate] || GATES.kennel;
const bossOf = def => (def.boss === true ? 'ashfang' : def.boss);

const BOSSES = {
  ashfang: {
    name: 'Ashfang', title: 'THE KENNEL ALPHA', bar: 'ASHFANG, THE KENNEL ALPHA', size: 66,
    tones: ['#ff5a28', '#ffb48a', '#2a0808', '#ff9a6a'],
    act2: ['#ffb070', '#ff7a2a'],
    xp: 300, will: 25, par: [150, 210], him: 'him',
    trick: run => ['Kennel breaker', Math.min(Math.round((run.cages || 0) * 3.4), 10)],
    earned: run => ({ nopot: run.potions === 0, fast: run.time < 150, parts: (run.parts || 0) >= 2, nohit: run.hits === 0, cages: (run.cages || 0) >= 3 }),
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
    get lab() { return ['snap', 'snap3', 'pounce', 'pounce3', 'charge', 'charge2', 'charge5', 'lunge', 'call', 'call2', 'stalk', 'stalk2', 'rebound', 'shake', 'kick', 'blaze', 'chain', 'bars', 'pack', 'jaw', ...(isRed() ? ['fling'] : [])]; },
    labAct(b, a) {
      if (a === 3) { G.room.torches.forEach(t => { t.out = true; }); Stage.darken(0.82); }
      // (Red: what the turn of Act II would have brought)
      if (b.red && a >= 2) { if (!b.twin) AshRed.twin(b); if (G.room.carcass && !G.room.carcass.gone) AshRed.leave(G.room.carcass); }
    },
    labCheck: ['FEEDING CHECK', b => { if (b.act === 1) { b.queue = []; b.go('feedGo'); } }],
  },
  vael: {
    name: 'Vael', title: 'THE OATHLESS', bar: 'VAEL, THE OATHLESS', size: 66,
    tones: ['#e8b860', '#fff0c4', '#120c08', '#f0d498'],
    act2: ['#ffe0a0', '#e0a040'],
    xp: 900, will: 15, par: [260, 350],
    trick: run => ['Never read', Math.max(0, 10 - 4 * (run.read || 0))],
    earned: run => ({ vNopot: run.potions === 0, vFast: run.time < 240, vParts: (run.parts || 0) >= 2, vRead: !run.read, vClash: run.clash === 3 }),
    record: s => ({ clears: (s.bosses.vael || {}).clears || 0, best: (s.bosses.vael || {}).best || null }),
    won(s, time) { const r = this.record(s); s.bosses.vael = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
    // he kneels in the middle of his hall, among every sword that was ever sworn there
    place(room) {
      setupHall(room);
      return new Vael(PIT.cx, PIT.cy - 120);
    },
    rise() { Sfx.play('vaelHorn'); Sfx.play('oathLit', 7); },
    lab: ['chain1', 'chain2', 'chain3', 'chain4', 'chain5', 'guard', 'draw3', 'draw5', 'sink', 'fan', 'fan3', 'wave', 'waveX', 'slip1', 'slip2', 'slip3', 'late1', 'late2', 'late3', 'volley', 'loose', 'shears', 'shears3', 'measure', 'measure2', 'gallows', 'gallows2', 'gallows3', 'word', 'word2', 'kneel', 'borrow', 'borrow2', 'circle'],
    labAct(b, a) { b.two = a === 3; Stage.darken([0.06, 0.26, 0.54][a - 1]); },
    labCheck: ['VOW', b => { b.queue = []; b.go('vowGo'); }],
  },
};
BOSSES.bell = {
  name: 'The Bell Warden', title: 'HE STILL RINGS THE HOURS', bar: 'THE BELL WARDEN', size: 58,
  tones: ['#3cf0c0', '#eafff8', '#04181a', '#a8ffe4'],
  act2: ['#a8ffe4', '#3cf0c0'],
  xp: 620, will: 20, par: [220, 300],
  trick: run => ['His own bell', Math.min((run.belled || 0) * 5, 10)],
  earned: run => ({ bNopot: run.potions === 0, bFast: run.time < 210, bParts: (run.parts || 0) >= 2, bNohit: run.hits === 0, bPeal: (run.belled || 0) >= 3 }),
  record: s => ({ clears: (s.bosses.bell || {}).clears || 0, best: (s.bosses.bell || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.bell = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  // somewhere in the dark at the far end of the nave
  place(room) {
    setupNave(room);
    const b = new BellWarden(PIT.cx, PIT.cy - 480);
    room.things.push(b.far);
    return b;
  },
  rise() {},                       // his shadow's bell makes no sound
  lab: ['toll1', 'toll3', 'long', 'short', 'ls', 'lsl', 'punch', 'rush', 'peal', 'hurl', 'fetch', 'cast', 'castS', 'skim', 'answer', 'rushS', 'out3', 'in3', 'roll', 'mace', 'sweep', 'bash', 'dong3', 'midnight', 'qhours', 'slack', 'choir', 'line'],
  labAct(b, a) { b.act = Math.min(2, a); },
  labCheck: ['REQUIEM', b => { if (b.act === 1) { b.queue = []; b.go('requiemGo'); } }],
};
BOSSES.matron = {
  name: 'Matron Silk', title: 'SHE KEEPS WHAT SHE CATCHES', bar: 'MATRON SILK', size: 66,
  tones: ['#ff5c96', '#ffe4ee', '#1a0814', '#ffb4d0'],
  act2: ['#ffc4dc', '#ff5c96'],
  xp: 780, will: 18, par: [240, 330],
  trick: run => ['Bare stone', Math.min((run.stone || 0) * 4, 10)],
  earned: run => ({ mNopot: run.potions === 0, mFast: run.time < 240, mParts: (run.parts || 0) >= 2, mNohit: run.hits === 0, mStone: (run.stone || 0) >= 3 }),
  record: s => ({ clears: (s.bosses.matron || {}).clears || 0, best: (s.bosses.matron || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.matron = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    setupLarder(room);
    return new Matron(PIT.cx, PIT.cy - 130);
  },
  rise() { Sfx.play('matScream', 0.8); },
  lab: ['stabs', 'spit', 'spit3', 'pull', 'bite', 'lunge', 'drop', 'pluck', 'net', 'barbs', 'brood', 'cage', 'venom', 'cradle', 'rope', 'loom', 'dress'],
  labAct(b, a) { b.bare = a === 3; b.full = a === 3 ? 0 : 1; if (a > 1) Web.pull(MATRON.weave.torn, 4000); if (a === 3) MatRed.moult(b); },
  labCheck: ['GREAT WEB', b => { if (b.act === 1) { b.queue = []; b.go('weaveGo'); } }],
};
BOSSES.thole = {
  name: 'Thole', title: 'THE UNYIELDING', bar: 'THOLE, THE UNYIELDING', size: 62,
  tones: ['#8fd024', '#f4ffb8', '#101c08', '#d4f07a'],
  act2: ['#f4ffb8', '#8fd024'],
  xp: 1050, will: 12, par: [260, 350],
  trick: run => ['Cut loose', Math.min(run.threads || 0, 10)],
  earned: run => ({ tNopot: run.potions === 0, tFast: run.time < 270, tParts: (run.parts || 0) >= 2, tNohit: run.hits === 0, tCut: (run.allCut || 0) >= 1 }),
  record: s => ({ clears: (s.bosses.thole || {}).clears || 0, best: (s.bosses.thole || {}).best || null }),
  won(s, time) { const r = this.record(s); s.bosses.thole = { clears: r.clears + 1, best: r.best === null || time < r.best ? time : r.best }; },
  place(room) {
    setupWatch(room);
    return new Thole(PIT.cx, PIT.cy - 470);
  },
  rise() { Sfx.play('thStill'); Sfx.play('thLay'); },
  lab: ['drill', 'litter', 'notmine', 'pair', 'spasm', 'bolt', 'whip', 'rend', 'home', 'roots', 'heart', 'outcry', 'stand', 'drop'],
  labAct(b, a) { b.labForm(a); },
  labCheck: ['HOLD', b => { b.queue = ['hold']; b.gapT = 0; }],
};
const bossInfo = () => BOSSES[G.boss ? G.boss.type : gateNow().boss];

// The nave: candles between the windows, and more standing in the water.
function setupNave(room) {
  room.cages = []; room.torches = [];
  for (const a of [-1.25, -0.62, 0.62, 1.25]) room.torches.push(pitTorch(PIT_BACK + a));
  for (const a of [-2.5, -1.85, 1.85, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
}

// The larder: her egg sacs hang in the wall, with the hunters' own lanterns between them.
function setupLarder(room) {
  room.cages = [-1.22, -0.64, 0.68, 1.26].map((a, i) => new EggSac(PIT_BACK + a, [88, 74, 78, 92][i]));
  room.torches = [];
  for (const a of [-0.94, -0.3, 0.3, 0.97]) room.torches.push(pitTorch(PIT_BACK + a));
  for (const a of [-2.5, -1.8, 1.8, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
  // a little of her web is already down, out by the wall
  for (let i = 0; i < 7; i++) { const p = pitPoint(PIT_BACK + [-2.5, -1.7, -1.1, -0.35, 0.8, 1.5, 2.3][i], 150); Web.patch(p.x, p.y, 104); }
  Web.settle();
}

// The watch hall: the watch's own lamps, and the four slabs they lie under.
function setupWatch(room) {
  room.cages = []; room.torches = [];
  for (const a of [-1.22, -0.66, 0.66, 1.22]) room.torches.push(pitTorch(PIT_BACK + a));
  for (const a of [-2.5, -1.85, 1.85, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
  room.slabs = [[-300, -150], [290, -170], [-280, 190], [310, 170]].map(([x, y], i) => new ThSlab(PIT.cx + x, PIT.cy + y, i + 3));
  room.things.push(...room.slabs);
}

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
