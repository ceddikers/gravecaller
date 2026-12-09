// Boss health curve (user, 2026-12-10): every boss gets more health, rising
// up the ladder from Ashfang at 1.25x to 3x, then holding at 3x.
// Scales each boss's base number once at load, so Red versions, later acts
// and the exam bosses (who size to the hunter) all follow it.
const BOSS_HP_MUL = [
  [ASH, 1.25], [BELL, 1.75], [MATRON, 2.25], [VAEL, 2.5], [RK_FIGHT, 2.75],
  [TH_FIGHT, 3], [ES_FIGHT, 3], [CH_FIGHT, 3], [SP_FIGHT, 3], [TW_FIGHT, 3],
  [DM_FIGHT, 3], [MG_FIGHT, 3], [RN_FIGHT, 3],
];
for (const [c, m] of BOSS_HP_MUL) c.hp = Math.round(c.hp * m);
