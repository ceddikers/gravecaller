'use strict';
// Plan 17 step 9, first part: two of the six planned level skills (docs/plan/17 section 3.2, 02 section 7.1). Numbers
// and words only; what they do in a fight and how each path draws them is jobs/levelskills.js. Their versions (A and
// B) are VER and MUTS in data/talents.js.
//   Mirror Veil   level 9   a stance: the first hit on him does no damage and he answers it with a cut
//   Dread Howl    level 11  a howl: small enemies are stunned, bosses and large enemies are marked for the shadows
//   Skybreaker    level 13  a leap to the cursor and a slam where he lands; wears a boss's part down twice as fast
//   Thousand Cuts level 15  a flurry of twelve cuts in front of him and a last cut; it leaves him with four pips
//   Ruler's Grasp level 17  he seizes a small enemy near the cursor (or tears a stone out of the floor) and hurls it
//   Quicksilver   level 20  for a while he moves and attacks faster, and his dashes come back sooner

// stance: how long he holds it. The answer is VEIL_CUT. moveK: how fast he walks in the stance
const VEIL = { id: 'VEIL', stance: 1.2, moveK: 0.25, mult: 3, stagger: 18, cost: 20, cd: 15 };
// r: how far it reaches. stun: how long small enemies are stunned. mark: how long a boss or large enemy is marked,
// markK: how much more the shadows deal to it while it is
const HOWL = { id: 'HOWL', wind: 0.26, active: 0.06, rec: 0.36, moveK: 0.15, r: 260, stun: 2, mark: 8, markK: 0.15, cost: 20, cd: 14 };
// leap: how far he can go, height: how high. r: the slam's reach where he lands. part: how much faster it wears down the
// part under the cursor than a heavy attack does
const SKYB = { id: 'SKY', leap: 420, height: 130, r: 150, mult: 4, stagger: 18, part: 2, cost: 30, cd: 10 };
// time: how long the flurry lasts, n: how many cuts in it, each mult. last: the last cut. pips: what it leaves him with
const CUTS = { id: 'CUTS', time: 1.4, n: 12, mult: 0.45, last: 2, span: 1.5, range: 150, stagger: 2, lastStagger: 14, pips: 4, cost: 35, cd: 12 };
// pick: how near the cursor a small enemy has to be for him to seize it, reach: and how near him. far: how far the
// throw goes, speed: how fast
const GRASP = { id: 'GRASP', pick: 150, reach: 420, far: 640, speed: 1200, mult: 3.5, stagger: 12, cost: 25, cd: 9 };
// time: how long it lasts. speed: how much faster he moves and attacks. dash: how much faster his dashes come back
const QUICK = { id: 'QUICK', time: 8, speed: 0.3, dash: 1, cost: 30, cd: 25 };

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
SKILLS.sky = {
  name: 'Skybreaker', label: 'SKY', lvl: 13, cost: SKYB.cost, cd: SKYB.cd,
  line: `Leap up to ${SKYB.leap} units toward the cursor and slam down, hitting everything within ${SKYB.r} units of where you land. You can steer the leap until its highest point. On a boss, it wears down the part under the cursor ${SKYB.part} times as fast as a heavy attack.`,
  say: p => [['DAMAGE', sum1(p, SKYB.mult)], ['LEAP', `up to ${SKYB.leap} units`], ['REACH', `${SKYB.r} units round where you land`], ['STAGGER', `${SKYB.stagger}`], ['PARTS', `${SKYB.part}x a heavy attack`]],
};
SKILLS.cuts = {
  name: 'Thousand Cuts', label: 'CUTS', lvl: 15, cost: CUTS.cost, cd: CUTS.cd,
  line: `Cut ${CUTS.n} times in ${CUTS.time} s at everything in front of you, then a last, harder cut. You stand still while you do it. Afterwards you have ${CUTS.pips} pips.`,
  say: p => [['EACH CUT', `${sum1(p, CUTS.mult)}, ${CUTS.n} cuts in ${CUTS.time} s`], ['LAST CUT', sum1(p, CUTS.last)], ['REACH', `${CUTS.range} units, in front`], ['STAGGER', `${CUTS.stagger} a cut, ${CUTS.lastStagger} for the last`], ['PIPS', `${CUTS.pips} afterwards`]],
};
SKILLS.grasp = {
  name: "Ruler's Grasp", label: 'GRASP', lvl: 17, cost: GRASP.cost, cd: GRASP.cd, counter: true,
  line: `Seize a small enemy within ${GRASP.pick} units of the cursor, or if there is none, tear a stone out of the floor, and throw it toward the cursor. It hits the first enemy in its way, and a small enemy you threw is hit too. If it hits a boss that is flashing blue, it counts as a counter.`,
  say: p => [['DAMAGE', sum1(p, GRASP.mult)], ['SEIZES', `a small enemy within ${GRASP.pick} units of the cursor and ${GRASP.reach} of you`], ['THROW', `up to ${GRASP.far} units`], ['STAGGER', `${GRASP.stagger}`], ['COUNTERS', 'a boss flashing blue']],
};
SKILLS.quick = {
  name: 'Quicksilver', label: 'QUICK', lvl: 20, cost: QUICK.cost, cd: QUICK.cd,
  line: `For ${QUICK.time} s you move and attack ${Math.round(QUICK.speed * 100)}% faster, and your dash charges come back twice as fast.`,
  say: () => [['TIME', `${QUICK.time} s`], ['SPEED', `+${Math.round(QUICK.speed * 100)}% moving and attacking`], ['DASHES', 'charges come back twice as fast']],
};

// in the hub's list they come with the other level skills, before the boss skills
{
  const lvl = Object.keys(SKILLS).filter(id => SKILLS[id].lvl).sort((a, b) => SKILLS[a].lvl - SKILLS[b].lvl);
  for (const id of Object.keys(SKILLS)) if (!lvl.includes(id)) { const v = SKILLS[id]; delete SKILLS[id]; SKILLS[id] = v; }
}
