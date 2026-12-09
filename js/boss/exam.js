'use strict';
// The rank exams. A fight against someone as strong as whoever faces it, so his levels and his gear
// make no difference; only how well he fights does. He brings one boss shadow at most. He can try as often as he likes.
//
// Passing raises his rank, which opens that rank's gates, and adds a Command point.
//
// For D rank, he faces Rourke (boss/rourke.js) in his street; for C rank, Eschar (boss/eschar.js) in its field.

const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
const rankOf = s => RANKS[s.rank || 0];
// again: what its button says once it's passed, if it can be taken again. boss: who it's against.
// art: the look of the boss's room. leave: what the button to walk out says
const EXAMS = {
  D: { rank: 1, name: 'D-RANK EXAM', place: 'THE HOLLOW STREET', boss: 'rourke', art: 'street', again: 'FACE ROURKE AGAIN', leave: 'LEAVE THE STREET', open: s => s.clears > 0, gates: ['chapel', 'hall'] },
  C: { rank: 2, name: 'C-RANK PROMOTION', place: 'THE LAST FIELD', done: 'PROMOTED', boss: 'eschar', again: 'FACE ESCHAR AGAIN', open: s => !!(s.bosses.thole && s.bosses.thole.clears), gates: ['garden'] },
  B: { rank: 3, name: 'B-RANK PROMOTION', place: 'THE READING HALL', done: 'PROMOTED', boss: 'mage', art: 'reading', again: 'FACE THE ARCHMAGE AGAIN', open: s => !!(s.bosses.demon && s.bosses.demon.clears), gates: [] },
};
// The exam waiting for this hunter, if there is one. If not, one he has passed that can be taken again.
// The one boss shadow he may bring into an exam (the user, 2026-12-07: "you can use one boss shadow in rank ups cause
// thats the point of the game"): his lead if it is a boss shadow, else the first boss shadow he has out.
function examShadow(s) {
  const boss = sh => sh && sh.deployed && SHADOW_DEFS[sh.type] && SHADOW_DEFS[sh.type].boss, lead = leadOf(s.shadows);
  return boss(lead) ? lead : s.shadows.find(boss) || null;
}
const examFor = s => Object.keys(EXAMS).find(k => EXAMS[k].rank === (s.rank || 0) + 1 && EXAMS[k].open(s)) || Object.keys(EXAMS).find(k => EXAMS[k].again && EXAMS[k].rank === s.rank) || null;
const examPast = (s, k) => (s.rank || 0) >= EXAMS[k].rank;

// (The Measure, the stone shape of the hunter that was the D-rank exam before Rourke, was removed in plan 21: every exam
// has a boss of its own.)
const examRoom = id => ({ W: 1600, H: 1500, art: EXAMS[id].art || 'field', boss: EXAMS[id].boss, waves: [] });

function startExam(id) {
  G.exam = { id, lit: 0, litT: 0, foe: null, passed: false };
  startRun();
}
function endExam() { G.exam = null; Hub.enter('status'); }

function examPassed() {
  const E = EXAMS[G.exam.id], s = G.save;
  if (G.player.dead) return;
  G.exam.passed = true;
  G.exam.spoils = G.boss ? spoils(s, G.boss) : [];
  // his best time against a boss is kept, whether or not he has beaten it before. Nothing is kept from the boss lab
  if (E.boss && !G.lab) { const was = s.bosses[E.boss] || { clears: 0, best: null }, t = G.run.time; G.exam.time = t; G.exam.best = was.best === null || t < was.best; s.bosses[E.boss] = { clears: was.clears + 1, best: G.exam.best ? t : was.best }; G.exam.first = !was.clears; G.exam.xp = bossXp(E.boss, G.exam.first); gainXp(G.exam.xp); if (G.toast) { G.exam.note = G.toast.text; G.toast = null; } writeSave(); }   // (a new skill is said in the window, not over it)
  G.exam.up = s.rank < E.rank && !G.lab;
  // once only
  if (G.exam.up) {
    G.exam.opened = E.gates.filter(id => !gateOpen(s, id));
    s.rank = E.rank; s.command++;
    writeSave();
  } else G.exam.opened = [];
  Sfx.play('rankUp');
  G.sub = 'passed'; G.lockInput = true; Stage.letterbox(false);
}

function drawExamPassed() {
  const E = EXAMS[G.exam.id], w = 560, h = 356, x = (VW - w) / 2, y = 170, s = G.save;
  box(0, 0, VW, VH, 'rgba(2,6,20,0.55)');
  drawSpoils(G.exam.spoils, x + w + 16, y, 270);
  panel(x, y, w, h, G.exam.up ? E.done || E.name + ' PASSED' : 'DEFEATED AGAIN');
  if (G.exam.time !== undefined) txt(`TIME  ${fmtTime(G.exam.time)}${G.exam.up ? '' : G.exam.best ? '   A NEW BEST' : `   BEST  ${fmtTime(s.bosses[E.boss].best)}`}${G.exam.xp ? `   +${G.exam.xp} XP${G.exam.first ? `  (FIRST KILL × ${FIRST_KILL})` : ''}` : ''}`, VW / 2, y + 246, 13, '#ffd75a', 'center', 600, 2);
  if (G.exam.note) txt(G.exam.note, VW / 2, y + 270, 12, '#cfeaff', 'center', 700, 1);
  if (!G.exam.up) {
    txt(RANKS[s.rank], VW / 2, y + 160, 72, '#8ff0ff', 'center', 800);
    if (btn(VW / 2 - 125, y + h - 72, 250, 46, 'RETURN HOME')) endExam();
    return;
  }
  txt(RANKS[E.rank - 1], VW / 2 - 110, y + 150, 72, '#5c6c94', 'center', 800);
  for (let i = 0; i < 5; i++) diamond(VW / 2 - 36 + i * 18, y + 126, 3, Math.floor(G.time * 8) % 5 === i ? '#ffffff' : '#5fd0ff');
  txt(RANKS[E.rank], VW / 2 + 110, y + 150, 72, '#8ff0ff', 'center', 800);
  txt(`COMMAND ${s.command - 1}  TO  ${s.command}`, VW / 2, y + 194, 15, '#e4d8ff', 'center', 700, 2);
  const names = (G.exam.opened || []).map(id => GATES[id].name.toUpperCase());
  if (names.length) txt(`${names.length > 1 ? 'GATES' : 'GATE'} OPEN:  ${names.join('  AND  ')}`, VW / 2, y + 222, 13, '#ffd75a', 'center', 600, 1);
  if (btn(VW / 2 - 125, y + h - 72, 250, 46, 'RETURN HOME')) {
    const first = (G.exam.opened || [])[0];
    if (first) G.gate = first;
    endExam();
  }
}
