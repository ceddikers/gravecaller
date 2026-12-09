'use strict';
// Fight grade (the user, 2026-12-05: "Fight grade is cool, works nicely with the Arise chances - let's add a +1% to
// all stats for every S grade fight, +2% for SS, +3% for SSS").
//
// A letter for every boss kill, D to SSS, from its Dominance (calcDominance in data/data.js). His best grade with each
// boss is kept in s.grades. A best of S or better with a boss adds to all his stats (health, mana, attack, skill power
// and crit chance), once per boss: beating it again at S adds nothing more, so it can't be farmed, but raising that
// boss to SS or SSS does. S or better also adds to the chance of that boss rising (boss/arise.js).
// The rank exams have no Dominance, and FIGHT AGAIN pays nothing (world/again.js), so neither gives a grade.

const FGRADE = {
  names: ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'],
  min: [0, 40, 55, 70, 80, 90, 97],          // the Dominance each needs
  col: ['#8a94a8', '#7fd0a0', '#5fb8ff', '#b48cff', '#ffcf5a', '#ff9a3a', '#ff4a5a'],
  stats: [0, 0, 0, 0, 0.01, 0.02, 0.03],     // all stats, for a boss's best grade
  arise: [0, 0, 0, 0, 5, 10, 15],            // + to the chance to rise, for this kill's grade
};

const fightGrade = total => { let g = 0; FGRADE.min.forEach((m, i) => { if (total >= m) g = i; }); return g; };
const bestGrade = (s, type) => (s.grades && Number.isInteger(s.grades[type]) ? s.grades[type] : -1);
// What every boss's best grade adds to all his stats: 1.04 is +4%
function gradeK(s = G.save) {
  let k = 0;
  for (const t in s.grades || {}) if (BOSSES[t]) k += FGRADE.stats[s.grades[t]] || 0;
  return 1 + Math.round(k * 1000) / 1000;
}
const gradePct = (s = G.save) => Math.round((gradeK(s) - 1) * 100);

// A boss is dead: keep the grade if it is his best with it. more: what it added to his stats.
function keepGrade(s, type, g) {
  const was = bestGrade(s, type);
  if (g <= was) return { was, up: false, more: 0 };
  if (!s.grades || typeof s.grades !== 'object') s.grades = {};
  s.grades[type] = g;
  return { was, up: true, more: Math.round(((FGRADE.stats[g] || 0) - (FGRADE.stats[was] || 0)) * 100) };
}

// The letter, big, with a dark edge. SS and SSS shimmer a little.
function drawGradeLetter(g, x, y, size, t = 0) {
  const col = FGRADE.col[g], name = FGRADE.names[g];
  if (g >= 5) { ctx.save(); ctx.globalAlpha *= 0.25 + 0.15 * Math.sin(t * 4); txt(name, x, y + 2, size, '#ffffff', 'center', 800, 0, 'line'); ctx.restore(); }
  txt(name, x, y, size, col, 'center', 800, 0, 'line');
}

// What a grade is, for its tips
function gradeTip(s, type) {
  const best = bestGrade(s, type);
  return [
    ['Fight grade', 'title'],
    ['Every boss kill gets a fight grade from its Dominance:'],
    [FGRADE.names.map((n, i) => `${n} ${FGRADE.min[i]}+`).join('   '), 'num'],
    ['Your best grade with each boss adds to all your stats (health, mana, attack, skill power, crit chance): S +1%, SS +2%, SSS +3%. Each boss counts once.'],
    ['S or better also adds to the chance of the boss rising: S +5%, SS +10%, SSS +15%.'],
    ...(type ? [[`Your best with ${BOSSES[type].name}: ${best >= 0 ? FGRADE.names[best] : 'none yet'}`, 'num']] : []),
    [`All your stats now: +${gradePct(s)}%`, 'num'],
  ];
}

// On the results: this kill's grade, his best, and what it added
function drawGradeCard(res, x, y, w = 180, h = 236) {
  if (res.grade == null) return;
  res.gt = (res.gt || 0) + 1 / 60;
  const k = easeOut(clamp((res.gt - 0.3) / 0.35, 0, 1)), g = res.grade, type = res.type || (G.boss ? G.boss.type : gateNow().boss);
  slab(x, y, w, h);
  txt('FIGHT GRADE', x + w / 2, y + 30, 12, '#cfeaff', 'center', 700, 3);
  ctx.save(); ctx.globalAlpha *= k;
  drawGradeLetter(g, x + w / 2, y + 116 + Math.round((1 - k) * 12), g >= 5 ? (g === 6 ? 50 : 60) : 72, res.gt);
  ctx.restore();
  if (res.assist || (G.run && G.run.assist)) txt('ASSIST', x + w - 12, y + 30, 9, '#9fc4f0', 'right', 700, 1);   // (ui/access.js)
  const G_ = res.gradeKeep || { was: -1, up: false, more: 0 };
  if (G_.up && G_.was >= 0) txt(`NEW BEST  ·  WAS ${FGRADE.names[G_.was]}`, x + w / 2, y + 156, 10, '#ffd75a', 'center', 800, 1);
  else if (G_.up) txt('NEW BEST', x + w / 2, y + 156, 10, '#ffd75a', 'center', 800, 2);
  else txt(`BEST ${FGRADE.names[Math.max(0, bestGrade(G.save, type))]}`, x + w / 2, y + 156, 10, 'rgba(200,220,255,0.7)', 'center', 700, 2);
  if (G_.more) txt(`+${G_.more}% ALL STATS`, x + w / 2, y + 182, 12, '#8affb8', 'center', 800, 2);
  else if (g < 4) txt(`S AT ${FGRADE.min[4]} DOMINANCE`, x + w / 2, y + 182, 10, 'rgba(200,220,255,0.55)', 'center', 700, 1);
  if (FGRADE.arise[g] && res.odds) txt(`+${FGRADE.arise[g]}% TO RISE`, x + w / 2, y + 204, 10, '#b49cff', 'center', 800, 2);
  txt(`ALL STATS +${gradePct()}%`, x + w / 2, y + h - 14, 10, 'rgba(200,220,255,0.6)', 'center', 700, 1);
  tipFor(x, y, w, h, () => gradeTip(G.save, type));
}
