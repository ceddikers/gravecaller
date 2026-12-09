'use strict';
// The hunter's skills and the shadows' growth: numbers, unlocks and what their tooltips say.
// Design: docs/plan/02-combat-and-skills.md sections 4, 5, 7 and 8.
//
// Tooltips are built from the same numbers the fight uses, so they can't drift apart.

// moveK: how fast he can move while doing it (1 = running)
const VITAL = { id: 'VITAL', wind: 0.16, hold: 0.05, active: 0.07, rec: 0.26, span: 0.72, range: 158, mult: 3, stagger: 14, kb: 240, tier: 3, step: 50, counter: true, vital: true, moveK: 0.4, cost: 20, cd: 6 };
const CYCLONE = { id: 'CYCLONE', hits: 6, every: 0.2, mult: 0.6, range: 128, stagger: 2, kb: 60, tier: 2, moveK: 0.8, upkeep: 12, out: 0.22, cost: 25, cd: 8 };
// the Warden's own ring, borrowed. speed: how fast it runs out
const KNELL = { id: 'KNELL', wind: 0.26, active: 0.08, rec: 0.26, mult: 2.4, stagger: 16, kb: 260, tier: 3, r: 340, speed: 900, his: 1, moveK: 0.4, cost: 30, cd: 10 };
// a web thrown on the floor. reach: how far. life: how long it waits. bind: how long it holds something small
const TRAP = { id: 'TRAP', wind: 0.16, active: 0.06, rec: 0.24, mult: 1.6, stagger: 18, kb: 40, tier: 2, r: 100, reach: 330, fly: 0.28, life: 6, bind: 2, moveK: 0.6, cost: 20, cd: 12 };
// Thole's beam. wide: how wide it hits. span: how far round he sweeps it. len: how far it reaches
const OUTCRY = { id: 'OUTCRY', wind: 0.6, active: 0.8, rec: 0.3, mult: 5, stagger: 20, kb: 80, tier: 3, span: 1.047, len: 520, wide: 56, moveK: 0.001, cost: 35, cd: 16 };
// the dead get up. r: how near to him. since: how long ago they can have died. most, least: how many get
// up. life: how long for, and gutter: how much of that they flicker for. speed: how fast the call runs out
const GRAVE = { id: 'CALL', wind: 0.4, active: 0.12, rec: 0.34, hitAt: 0.2, moveK: 0.15, r: 520, since: 20, most: 12, least: 4, life: 10, gutter: 1.8, speed: 950, cost: 40, cd: 28 };
const BLINK = { range: 300, sink: 0.06, rise: 0.24, life: 2, safe: 0.3, cost: 15, cd: 7 };
// the answer to a perfect dodge: he steps through the dark to the attacker's back
const RIPOSTE = { id: 'RIPOSTE', wind: 0.1, hold: 0.04, active: 0.09, rec: 0.3, span: 2.2, range: 160, mult: 3, stagger: 18, kb: 260, tier: 4, plant: true, back: true, window: 1.2, reach: 420 };

const BACK = { arc: 2.094, dmg: 1.15, crit: 0.1 };     // more than 120° round from where it faces
const HEAD = { arc: 1.047, stagger: 1.25 };            // within 60° of where it faces
const CRIT = 1.8, DODGE_BONUS = 1.5;

const SLOT_KEYS = ['Q', 'E', 'R', 'T'];   // (the four slots' names inside the game; the keys they are on: slotKey)
const slotKey = i => Bind.label(SKILL_ACTS[i]);
const hit1 = (p, m) => Math.round(p.atkP * m * p.skillP);
const sum1 = (p, m) => `${p.atkP} attack × ${m} × ${p.skillP.toFixed(2)} skill = ${hit1(p, m)}`;

// lvl: the level it is learned at; or owned(save)
// say(p): [heading, text] pairs for its card, worked out for the hunter p
const SKILLS = {
  rend: {
    name: 'Umbral Rend', label: 'REND', lvl: 1, cost: REND.cost, cd: REND.cd,
    line: 'Throw a crescent that cuts through everything in its path.',
    say: p => [['DAMAGE', verIs('rend', 'A') ? sum1(p, TWIN.mult) + ' a hit' : sum1(p, REND.mult)], ['REACH', `${meters(Math.round(REND.speed * REND.life))}, through every enemy`], ['STAGGER', `${REND.stagger}`], ['MOVING', '60% speed']],
  },
  shade: {
    name: 'Shade Step', label: 'SHADE', lvl: 3, cost: BLINK.cost, cd: BLINK.cd,
    line: 'Step through the dark toward the cursor. The shade you leave behind draws attacks.',
    say: p => [['REACH', `up to ${meters(BLINK.range)}`], ['UNTOUCHABLE', `${BLINK.safe} s`], ...(verIs('shade', 'B') ? [] : [['SHADE', `lasts ${BLINK.life} s, and nothing can end it early`]]), ...(mutOf('shade') ? [] : [['DAMAGE', 'none']])],
  },
  vital: {
    name: 'Vital Thrust', label: 'VITAL', lvl: 5, cost: VITAL.cost, cd: VITAL.cd, counter: true,
    line: 'One deep thrust. From behind it always crits.',
    say: p => [['DAMAGE', sum1(p, VITAL.mult)], ['FROM BEHIND', `× ${BACK.dmg} and × ${CRIT} crit = ${Math.round(p.atkP * VITAL.mult * p.skillP * BACK.dmg * CRIT)}`], ['STAGGER', `${VITAL.stagger}, or ${VITAL.stagger * 2} from behind`], ['MOVING', '40% speed']],
  },
  cyclone: {
    name: 'Cyclone Cut', label: 'CYCLONE', lvl: 7, cost: CYCLONE.cost, cd: CYCLONE.cd,
    line: 'Spin with the blade out. Keep the key held to keep spinning.',
    say: p => [['EACH HIT', sum1(p, CYCLONE.mult)], ['HITS', `${CYCLONE.hits} in ${(CYCLONE.hits * CYCLONE.every).toFixed(1)} s, then one every ${CYCLONE.every} s while held`], ['HOLDING', `${CYCLONE.upkeep} mana a second`], ['STAGGER', `${CYCLONE.stagger} a hit`], ['MOVING', '80% speed']],
  },
  lunge: {
    name: 'Alpha Lunge', label: 'LUNGE', owned: s => s.linkSkill, how: "Break Ashfang's fang", cost: LUNGE.cost, cd: LUNGE.cd,
    line: "Ashfang's own lunge. If his shadow is out, he attacks with you.",
    say: p => [['DAMAGE', sum1(p, LUNGE.mult)], ['REACH', `${meters(Math.round(LUNGE.speed * LUNGE.dur))}, through every enemy`], ['STAGGER', `${LUNGE.stagger}`], ['UNTOUCHABLE', `${(LUNGE.dur + LUNGE.after).toFixed(1)} s`], ['ASHFANG', 'lunges too, at twice his damage']],
  },
};

SKILLS.toll = {
  name: 'Toll', label: 'TOLL', owned: s => !!s.bellSkill, how: "Crack the Bell Warden's bell", cost: KNELL.cost, cd: KNELL.cd,
  line: "Strike the floor, and a ring runs out from you. If the Bell Warden's shadow is out, he rings with you.",
  say: p => [['DAMAGE', sum1(p, KNELL.mult)], ['REACH', `${meters(KNELL.r)}, through every enemy`], ['STAGGER', `${KNELL.stagger}`], ['BELL WARDEN', `rings too, for ${Math.round(KNELL.his * 100)}% of his damage, and everything he hits turns to him`], ['MOVING', '40% speed']],
};

SKILLS.trap = {
  name: 'Web Trap', label: 'TRAP', owned: s => !!s.silkSkill, how: "Break Matron Silk's spinnerets", cost: TRAP.cost, cd: TRAP.cd,
  line: "Throw a web on the floor toward the cursor. It catches whatever walks into it. If Matron Silk's shadow is out, she comes for the first thing it catches.",
  say: p => [['DAMAGE', sum1(p, TRAP.mult)], ['WIDTH', `${meters(TRAP.r * 2)}, for ${TRAP.life} s`], ['SMALL ENEMIES', `held for ${TRAP.bind} s`], ['THE REST', `${TRAP.stagger} Stagger`], ['CATCHES', 'each enemy once']],
};

SKILLS.outcry = {
  name: 'Outcry', label: 'OUTCRY', owned: s => !!s.tholeSkill, how: "Break Thole's shoulder", cost: OUTCRY.cost, cd: OUTCRY.cd,
  line: "Stand still, gather a beam, then sweep it across. Dashing stops it. If Thole's shadow is out, he sweeps back the other way.",
  say: p => [['DAMAGE', sum1(p, OUTCRY.mult)], ['REACH', `${meters(OUTCRY.len)}, through every enemy`], ['SWEEP', `60 degrees, in ${OUTCRY.active} s, after ${OUTCRY.wind} s`], ['STAGGER', `${OUTCRY.stagger}`], ['THOLE', 'hits for twice his damage']],
};

SKILLS.grave = {
  name: 'Gravecall', label: 'GRAVE', owned: s => Shown.grave(s), how: 'Defeat the Bell Warden', cost: GRAVE.cost, cd: GRAVE.cd,
  line: 'Every small enemy that just died near you gets up and fights for you. They come back at full strength, not as weak as the ones you killed.',
  say: p => [['RAISES', `up to ${GRAVE.most}, for ${GRAVE.life} s`], ['REACH', `${meters(GRAVE.r)}`], ['THE DEAD', `for ${GRAVE.since} s after they fall. A low flame burns on each`], ['TOO FEW', `this gate's own dead make up ${GRAVE.least}`], ['COMMAND', 'none']],
};

const ownsSkill = (s, id) => !!SKILLS[id] && (SKILLS[id].owned ? !!SKILLS[id].owned(s) : s.level >= SKILLS[id].lvl);
const slotOf = (s, id) => s.loadout.indexOf(id);

// A new skill goes into the first empty slot. Returns its key, or '' if they are all full.
function equipNew(s, id) {
  if (slotOf(s, id) >= 0) return slotKey(slotOf(s, id));
  const i = s.loadout.indexOf(null);
  if (i < 0) return '';
  s.loadout[i] = id;
  return slotKey(i);
}
// Puts a skill in a slot. If it was already in another one, the two change places.
function equipSkill(s, id, slot) {
  const from = slotOf(s, id);
  if (from >= 0) s.loadout[from] = s.loadout[slot];
  s.loadout[slot] = id;
}
// Four slots (five with the Fifth Seal talent: jobs/umbra-vessel.js), each holding one skill he really has, or nothing.
function fixLoadout(s) {
  if (typeof seal5Sync === 'function') seal5Sync(s);
  const seen = new Set(), list = Array.isArray(s.loadout) ? s.loadout : [];
  s.loadout = SLOT_KEYS.map((k, i) => { const id = list[i]; if (typeof id !== 'string' || !ownsSkill(s, id) || seen.has(id)) return null; seen.add(id); return id; });
}

// The first Ashfang kill gives this, not the D rank, so hunters have it for the exam.
const hasStep = s => s.clears > 0;
const hasCrown = s => Shown.crown(s);   // (plan 21: a second boss, or a shadow at level 2; data/shown.js)

// ---------------------------------------------------------------- Authority

const AUTH = {
  seg: 100, max: 300,
  smash: [6, 9, 12, 15, 18, 22],   // by pips spent, when the finisher connects
  dodge: 15, counter: 30, stagger: 25, part: 40,
  shadow: 1.5, shadowCap: 20, shadowTime: 10,
};

// ---------------------------------------------------------------- shadows

const REFORM = { time: 20, cost: 15, hold: 0.6 };
const SHADOW_HP = 1.6;                                  // a shadow's health against the living enemy's
const shadowLvlMult = lv => 1 + 0.08 * (lv - 1);
const shadowXpNeed = lv => Math.round(xpCurve(lv) * 0.6);
const STORED_XP = 0.25;
const AWAY_XP = 0.5;                                   // away working through the Low Gate (shadows/dispatch.js)

// Passive traits, earned at level 5. k: the number the fight uses.
const TRAITS = {
  fangling: { name: 'Pack Sense', k: 0.15, most: 3, say: T => `+${T.k * 100}% damage for each other Fangling fighting beside it, up to +${Math.round(T.k * T.most * 100)}%` },
  ridgeback: { name: 'Stoneback', k: 0.7, say: T => `takes ${Math.round((1 - T.k) * 100)}% less damage` },
  ashfang: { name: 'From the Dark', k: 1.3, say: T => `+${Math.round((T.k - 1) * 100)}% damage from behind` },
};
TRAITS.bell = { name: 'Moored', k: 0.65, arc: 1.4, say: T => `takes ${Math.round((1 - T.k) * 100)}% less damage from the front` };
TRAITS.matron = { name: 'Larder', k: 1.3, say: T => `+${Math.round((T.k - 1) * 100)}% damage to what is held in silk, and to a fallen boss` };
TRAITS.thole = { name: 'Last Relief', k: 1.3, half: 0.5, say: T => `+${Math.round((T.k - 1) * 100)}% damage to anything below half health` };
TRAITS.serpent = { name: 'New Skin', k: 0.7, half: 0.5, say: T => `takes ${Math.round((1 - T.k) * 100)}% less damage while above half health` };
TRAITS.chiyo = { name: 'First Bloom', k: 1.25, half: 0.5, say: T => `+${Math.round((T.k - 1) * 100)}% damage to anything above half health` };
const GNASH = { mult: 0.9, span: 1.9, reach: 78, wind: 0.2, dur: 0.56, stagger: 1.5 };

// One signature each, for one segment of Authority. up: what changes at level 15.
// The nine monsters met in trials use one of their own moves (move), at sigMult times its damage.
const SIG_MULT = 3, SIG_STAGGER = 10;
const SIGS = {
  fangling: { name: 'Rending Rush', n: [3, 5], mult: 2, say: (S, hi) => `${S.n[+hi]} lunges in a row, each at ${S.mult} times its damage` },
  ridgeback: { name: 'Quake', r: [150, 200], mult: 3, stagger: 14, grow: S => `reaches ${meters(S.r[1])}`, say: (S, hi) => `leaps and lands on its mark: ${S.mult} times its damage and ${S.stagger} Stagger to everything within ${meters(S.r[+hi])}` },
  ashfang: { name: 'Pack Howl', t: [6, 9], you: 0.2, grow: S => `lasts ${S.t[1]} s`, say: (S, hi) => `for ${S.t[+hi]} s he is faster and hits 30% harder, and you attack and run ${S.you * 100}% faster` },
  vael: { name: 'Oathless Draw', move: 'draw', say: () => `cuts straight through everything in his way: ${SIG_MULT} times his draw, adding ${SIG_STAGGER} Stagger to the first enemy he hits` },
  bell: { name: 'Toll', move: 'toll', say: () => `rings his bell: ${SIG_MULT} times his damage within ${meters(260)}, and ${SIG_STAGGER} Stagger to the first enemy. All turn to him for ${TAUNT} s` },
  matron: { name: 'Her Net', move: 'net', say: () => `throws her net, ${meters(MS.r * 2)} wide: ${SIG_MULT} times its damage, and ${SIG_STAGGER} Stagger to the first enemy. Small ones are held for ${MS.hold} s` },
  thole: { name: 'Reaching', move: 'reach', say: () => `brings hands up in 3 lines, or 5 from Knight: ${SIG_MULT} times his damage, and ${SIG_STAGGER} Stagger to the first enemy` },
  serpent: { name: 'Grave Wheel', move: 'wheel', say: () => `whips round once with the blade in its jaws: ${SIG_MULT} times its damage to everything round it, and ${SIG_STAGGER} Stagger to the first enemy` },
  chiyo: { name: 'Elsewhere', move: 'away', say: () => `sweeps a giant blade of blossoms across its mark: ${SIG_MULT} times her damage, and ${SIG_STAGGER} Stagger to the first enemy` },
  toller: { name: 'Small Hours', move: 'ring' },
  weaver: { name: 'Last Stitch', move: 'cast' },
  watchman: { name: 'By the Numbers', move: 'drill' },
  bearer: { name: 'Shared Weight', move: 'send' },
  clutch: { name: 'Held Fast', move: 'grab' },
  hookman: { name: 'Short Haul', move: 'gaff' },
  prentice: { name: 'Bite Deep', move: 'chop' },
  oathblade: { name: 'Kept Word', move: 'fell' },
  oathlance: { name: 'Long Watch', move: 'charge' },
  thrall: { name: 'Last Rites', move: 'slam' },
  acolyte: { name: 'The Long Hook', move: 'hook' },
  warden: { name: 'Lights Out', move: 'mace' },
  spiderling: { name: 'Dropped Thread', move: 'pounce' },
  leaper: { name: 'Look Up', move: 'leap' },
  imp: { name: 'Big Joke', move: 'lob' },
  golem: { name: 'Pressure Drop', move: 'slam' },
  stormling: { name: 'Thunderhead', move: 'dive' },
  eel: { name: 'Old Hunger', move: 'bite' },
};
const sigSay = (type, hi = false) => { const S = SIGS[type]; return S.say ? S.say(S, hi) : `rises beside its mark and uses its ${S.move} at ${SIG_MULT} times its damage, adding ${SIG_STAGGER} Stagger to the first enemy it hits`; };
