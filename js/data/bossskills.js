'use strict';
// Plan 17 step 8: the five boss skills that were still missing (docs/plan/17 section 3.3), each learned by breaking a
// part of that boss, as the other eight are. Numbers and words only; what they do in a fight, how they look and how
// they are learned is in jobs/bossskills.js. Their versions (A and B) are VER and MUTS in data/talents.js.
//   Oathless Draw  Vael's gauntlet     a draw-cut down a line; pressed just as a hit comes, it answers it
//   Dead Aim       either of Rourke's guns   the shadow hand becomes a pistol: three aimed shots
//   Blood Wing     Eschar's crystal    a wing of shade sweeps a wide arc in front, and carries him back
//   Sheathe        Chiyo's sword guard   he sheathes; the next press draws, harder the longer he waited
//   Millstone      the serpent's tail  a ring of coils turns round him, cutting and knocking thrown things away

// through: he goes down the line himself, as Moonline does. guard: how long after the press a hit on him is answered.
// answer: what the cut deals when it answers (instead of mult)
const ODRAW = { id: 'ODRAW', wind: 0.14, hold: 0.05, active: 0.1, rec: 0.32, range: 140, span: 0.6, mult: 4, stagger: 18, kb: 260, tier: 3, move: 300, hitAt: 1, through: true, lane: 92, moveK: 1, counter: true, guard: 0.15, answer: 6, cost: 25, cd: 9 };
// three shots from the shadow hand. gap: between shots. speed, reach: the rounds'. last: the third one's push
const DEADAIM = { id: 'DEADAIM', wind: 0.12, active: 0.42, rec: 0.22, mult: 1.3, stagger: 5, kb: 60, tier: 2, n: 3, gap: 0.15, speed: 1900, reach: 640, last: { kb: 380, stagger: 12 }, moveK: 0.55, cost: 20, cd: 8 };
// a wing of shade swept round in front. back: how far it carries him after. heal: health won back for each enemy it
// hits, most: at most
const BLOODW = { id: 'BLOODW', wind: 0.2, hold: 0.04, active: 0.14, rec: 0.36, span: 2.6, range: 215, mult: 3.5, stagger: 16, kb: 300, tier: 3, back: 95, heal: 0.03, most: 0.08, moveK: 0.3, cost: 30, cd: 12 };
// sheathed: how long he can wait. lo, hi: the draw's damage after no wait and after the whole wait. moveK: how fast
// he walks while sheathed
const SHEATHE = { id: 'SHEATHE', wait: 2, lo: 2.5, hi: 5.5, span: 1.5, range: 210, stagger: 24, kb: 320, tier: 4, moveK: 0.6, cost: 25, cd: 10 };
// a ring of coils round him. r: its middle, w: how thick. hits: how many times it cuts, over time seconds.
// wider: with the serpent's shadow out, the ring is this much wider
const MILL = { id: 'MILL', time: 2.5, hits: 6, mult: 0.7, r: 120, w: 44, stagger: 4, kb: 140, tier: 2, wider: 1.4, moveK: 0.85, cost: 30, cd: 14 };

SKILLS.odraw = {
  name: 'Oathless Draw', label: 'DRAW', owned: s => !!s.vaelSkill, how: "Break Vael's gauntlet", cost: ODRAW.cost, cd: ODRAW.cd, counter: true,
  line: `Draw and cut straight down a line toward the cursor, going through everything on it. If a hit lands on you within ${ODRAW.guard} s of pressing it, you take no damage from that hit and the cut deals more. If Vael's shadow is out, he draws from the far end of the line.`,
  say: p => [['DAMAGE', sum1(p, ODRAW.mult)], ['IF HIT AS YOU PRESS', `${sum1(p, ODRAW.answer)}, if a hit lands within ${ODRAW.guard} s of the press. You take no damage from that hit`], ['REACH', `${ODRAW.move} units`], ['STAGGER', `${ODRAW.stagger}`], ['VAEL', 'draws too, from the far end']],
};
SKILLS.deadaim = {
  name: 'Dead Aim', label: 'AIM', owned: s => !!s.rourkeSkill, how: "Break one of Rourke's guns", cost: DEADAIM.cost, cd: DEADAIM.cd, noExam: true,
  line: 'Your shadow hand becomes a pistol. Three quick shots at the cursor. The third one knocks enemies back.',
  say: p => [['EACH SHOT', sum1(p, DEADAIM.mult)], ['REACH', `${DEADAIM.reach} units, the first enemy in the way`], ['STAGGER', `${DEADAIM.stagger} a shot, ${DEADAIM.last.stagger} for the third`], ['MOVING', `${Math.round(DEADAIM.moveK * 100)}% speed`], ['EXAMS', 'not in exams']],
};
SKILLS.bloodwing = {
  name: 'Blood Wing', label: 'WING', owned: s => !!s.escharSkill, how: "Break Eschar's crystal", cost: BLOODW.cost, cd: BLOODW.cd, noExam: true,
  line: `A wing of shade opens at your back and sweeps a wide arc in front of you, then carries you back a step. Each enemy it hits gives back ${Math.round(BLOODW.heal * 100)}% of your health, up to ${Math.round(BLOODW.most * 100)}%.`,
  say: p => [['DAMAGE', sum1(p, BLOODW.mult)], ['REACH', `${BLOODW.range} units, a wide arc in front`], ['HEALTH', `${Math.round(BLOODW.heal * 100)}% for each enemy hit, ${Math.round(BLOODW.most * 100)}% at most`], ['STAGGER', `${BLOODW.stagger}`], ['EXAMS', 'not in exams']],
};
SKILLS.sheathe = {
  name: 'Sheathe', label: 'SHEATHE', owned: s => !!s.chiyoSkill, how: "Break Chiyo's sword guard", cost: SHEATHE.cost, cd: SHEATHE.cd,
  line: `Sheathe your weapon. Your next attack or a second press draws it in one cut, harder the longer you waited, up to ${SHEATHE.wait} s. A perfect dodge while sheathed draws at full strength at once. If Chiyo's shadow is out, she draws with you from the other side.`,
  say: p => [['DAMAGE', `${hit1(p, SHEATHE.lo)} drawn at once, up to ${hit1(p, SHEATHE.hi)} after ${SHEATHE.wait} s`], ['REACH', `${SHEATHE.range} units in front`], ['STAGGER', `${SHEATHE.stagger}`], ['SHEATHED', `you walk at ${Math.round(SHEATHE.moveK * 100)}% speed`], ['CHIYO', 'draws too, from the other side']],
};
SKILLS.millstone = {
  name: 'Millstone', label: 'MILL', owned: s => !!s.serpentSkill, how: "Break the Living Sheath's tail", cost: MILL.cost, cd: MILL.cd,
  line: `A ring of coils turns round you for ${MILL.time} s, cutting whatever is on it ${MILL.hits} times. Enemy shots and small thrown things that touch it are destroyed. If the Living Sheath's shadow is out, the ring is wider.`,
  say: p => [['EACH HIT', sum1(p, MILL.mult)], ['HITS', `${MILL.hits} in ${MILL.time} s`], ['REACH', `${MILL.r - MILL.w / 2} to ${MILL.r + MILL.w / 2} units round you`], ['ENEMY SHOTS', 'destroyed when they touch it (not large ones)'], ['LIVING SHEATH', `the ring is ${Math.round((MILL.wider - 1) * 100)}% wider`]],
};
