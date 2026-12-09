'use strict';
// The Ronin General's gate: the first B-rank gate, opened by the B-rank promotion (docs/plan/19 section 1).
// Its own three floors (boss/temple-floors.js): the temple's outer stairs, the scriptorium, the sword garden. Its
// monsters are his students and the ink spirits of his school (monsters/temple.js), a floor to each third of this list.
const TEMPLE_ROOMS = [
  { art: 'tStair', xp: 560, picks: ['columns', 'yard', 'run'], mixes: [
    [[['pupil', 2]], [['pupil', 1], ['brushmonk', 1]]],
    [[['brushmonk', 2]], [['pupil', 2]]],
    [[['pupil', 3]], [['sealbearer', 1]]],
    [[['pupil', 1], ['brushmonk', 1]], [['pupil', 2], ['brushmonk', 1]]],
  ] },
  { art: 'tScript', xp: 600, picks: ['columns', 'broken', 'run', 'cross'], mixes: [
    [[['inkspirit', 1], ['brushmonk', 1]], [['pupil', 2], ['inkspirit', 1]]],
    [[['brushmonk', 2], ['pupil', 1]], [['inkspirit', 2]]],
    [[['pupil', 2], ['inkspirit', 1]], [['sealbearer', 1], ['brushmonk', 1]]],
    [[['inkspirit', 1], ['pupil', 2]], [['brushmonk', 1], ['inkspirit', 1], ['pupil', 1]]],
  ] },
  { art: 'tGarden', xp: 650, picks: ['broken', 'columns', 'cross', 'yard'], mixes: [
    [[['sealbearer', 1], ['pupil', 2]], [['inkspirit', 1], ['brushmonk', 2]]],
    [[['pupil', 3]], [['sealbearer', 1], ['inkspirit', 1]]],
    [[['sealbearer', 2]], [['pupil', 2], ['brushmonk', 1]]],
    [[['brushmonk', 2], ['inkspirit', 1]], [['sealbearer', 1], ['pupil', 2]]],
  ] },
  { W: 1600, H: 1500, art: 'court', boss: 'ronin' },
];
GATES.temple = { name: 'The Ink Temple', rank: 'B-RANK GATE', boss: 'ronin', rooms: TEMPLE_ROOMS, open: s => (s.rank || 0) > 2, how: 'Earn the B-rank promotion to open it', level: 21, glow: '#c42e24' };
// ?lab=ronin: straight into his courtyard (the lab starts a run in G.gate's boss room)
if (/[?&]lab=ronin(&|$)/.test(location.search)) G.gate = 'temple';
// (the promotion says it opened; the exams load after this)
window.addEventListener('load', () => {
  if (typeof EXAMS !== 'undefined' && EXAMS.B && !EXAMS.B.gates.includes('temple')) EXAMS.B.gates.push('temple');
  // the bestiary: after the Archmage, his moves under their own names; FIGHT AGAIN from either form
  if (typeof BOSS_ORDER !== 'undefined' && !BOSS_ORDER.includes('ronin')) BOSS_ORDER.push('ronin');
  if (typeof WATCH_NAMES !== 'undefined') WATCH_NAMES.ronin = Object.fromEntries(BOSSES.ronin.lab.filter(id => RN_ACTS[id] && RN_ACTS[id].name).map(id => [id, RN_ACTS[id].name]));
  if (typeof AGAIN_ACTS !== 'undefined') AGAIN_ACTS.ronin = [1, 0.58];
  // first-time tips, each when it first matters
  if (typeof TUT_FIGHT === 'undefined') return;
  const rn = c => !!c.b && c.b.type === 'ronin' && !c.b.dead;
  Object.assign(TUT_FIGHT, {
    rnStance: { title: 'STANCES', at: null, when: c => rn(c) && c.b.act === 2 && c.b.state !== 'release' && !c.b.M && c.b.state !== 'last',
      say: () => ['He fights in one stance at a time, and the spirit behind him shows which. He changes stance every two or three attacks.', 'TIGER charges and claws. CRANE strikes from above, and while he stands still in it, hitting him gets you cut back. SERPENT reaches far and coils.'] },
    rnSeal: { title: 'THE SEAL', at: null, when: c => rn(c) && !!c.b.M && c.b.M.id === 'seal' && c.b.M.phase === 'live',
      say: () => ['A great seal hangs over the court on four cords. Hit the iron ring at the end of each cord to cut it.', 'Cut all four in 30 seconds and the seal falls on him. If not, it falls on you.'] },
    rnDot: { title: 'THE DRAGON', at: null, when: c => rn(c) && !!c.b.M && c.b.M.id === 'dot' && c.b.M.phase === 'live',
      say: () => ['He is painting a dragon along the floor. Break the red knots on its body before he paints its eyes (30 seconds).', 'Wet ink slows you. Break all five knots and the painting tears.'] },
    rnDuel: { title: 'ONE CUT', at: null, when: c => rn(c) && c.b.state === 'last' && !c.b.duelBlue,
      say: () => ['When the blue ring under you fills, counter. Too early or too late and his cut lands.'] },
  });
});
