'use strict';
// Plan 17 step 9, first part: two of the six planned level skills (docs/plan/17 section 3.2, 02 section 7.1). Numbers
// and words only; what they do in a fight and how each path draws them is jobs/levelskills.js. Their versions (A and
// B) are VER and MUTS in data/talents.js.
//   Mirror Veil   level 9   a stance: the first hit on him does no damage and he answers it with a cut
//   Dread Howl    level 11  a howl: small enemies are stunned, bosses and large enemies are marked for the shadows

// stance: how long he holds it. The answer is VEIL_CUT. moveK: how fast he walks in the stance
const VEIL = { id: 'VEIL', stance: 1.2, moveK: 0.25, mult: 3, stagger: 18, cost: 20, cd: 15 };
// r: how far it reaches. stun: how long small enemies are stunned. mark: how long a boss or large enemy is marked,
// markK: how much more the shadows deal to it while it is
const HOWL = { id: 'HOWL', wind: 0.26, active: 0.06, rec: 0.36, moveK: 0.15, r: 260, stun: 2, mark: 8, markK: 0.15, cost: 20, cd: 14 };

SKILLS.veil = {
  name: 'Mirror Veil', label: 'VEIL', lvl: 9, cost: VEIL.cost, cd: VEIL.cd, counter: true,
  line: `Stand ready for ${VEIL.stance} s. The first hit that lands on you in that time does no damage, and you answer it with a cut toward whatever struck you. Grabs go through it. If it stops a boss's hit, the cut counts as a counter.`,
  say: p => [['STANCE', `${VEIL.stance} s, walking at ${Math.round(VEIL.moveK * 100)}% speed`], ['ANSWER', sum1(p, VEIL.mult)], ['STAGGER', `${VEIL.stagger}`], ['GRABS', 'not stopped']],
};
SKILLS.howl = {
  name: 'Dread Howl', label: 'HOWL', lvl: 11, cost: HOWL.cost, cd: HOWL.cd,
  line: `Howl. Small enemies within ${HOWL.r} units are stunned for ${HOWL.stun} s. Bosses and large enemies in reach are marked for ${HOWL.mark} s, and your shadows deal ${Math.round(HOWL.markK * 100)}% more damage to them.`,
  say: () => [['REACH', `${HOWL.r} units all round`], ['STUNNED', `small enemies, ${HOWL.stun} s`], ['MARKED', `bosses and large enemies, ${HOWL.mark} s: +${Math.round(HOWL.markK * 100)}% from your shadows`]],
};

// in the hub's list they come with the other level skills, before the boss skills
{
  const lvl = Object.keys(SKILLS).filter(id => SKILLS[id].lvl).sort((a, b) => SKILLS[a].lvl - SKILLS[b].lvl);
  for (const id of Object.keys(SKILLS)) if (!lvl.includes(id)) { const v = SKILLS[id]; delete SKILLS[id]; SKILLS[id] = v; }
}
