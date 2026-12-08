'use strict';
// The Throne: every talent, what it costs to reach, and the two versions of each skill.
// Design: docs/plan/02-combat-and-skills.md sections 7 and 10. What they do in a fight is in
// player/talents.js; the screen is ui/throne.js.
//
// Tooltips are built from the same numbers the fight uses, so they can't drift apart.

const TN = {
  sunder: 0.5,
  footing: 0.5,   // each Sure Footing: this much longer before he can be knocked down again (player.js KNOCK.guard)
  moving: 0.8,
  honed: { every: 3, k: 0.3 },
  launcher: { dmg: 1.25, hold: 300, boss: 2 },
  roll: { at: 0.3, pips: 2 },
  aftercut: { delay: 0.6, k: 0.4 },
  reach: { mult: 1.5, stagger: 4, speed: 800, life: 0.5 },
  rhythm: 3,
  slip: 4,
  ghost: 1.5,
  blink: { mult: 1.2, stagger: 3, kb: 120, tier: 2, reach: 34 },
  predator: { hits: 5, gap: 4, time: 3, rest: 6 },
  tempo: { k: 0.05, most: 5 },
  late: { t: 0.1, counter: 0.9, mp: 5 },
  after: { hits: 3, k: 0.5, life: 10, reach: 420, lag: 0.14 },
  charged: { most: 0.8, k: 0.4 }, cross: { t: 0.15, k: 1.5 }, whetstone: 0.5, answer: 0.25, read: { k: 0.03, most: 0.12 }, backstep: 0.8,
  trophy: 0.05, salt: 1.15, hands: 1.3,
  // by the shadow's grade: Common to Marshal (Marshal only from a Red Gate)
  wolf: { k: [0.4, 0.5, 0.6, 0.75, 0.9], speed: 1250, reach: 440 },
  mirror: { k: [0.4, 0.5, 0.6, 0.75, 0.9], delay: 0.17 },
  silk: { slow: [0.7, 0.64, 0.58, 0.5, 0.42], stagger: [3, 4, 5, 6, 7], r: 125, life: 4 },
  hold: [0.4, 0.6, 0.8, 1, 1.25],
  sentence: [1.5, 1.75, 2, 2.4, 2.8],
  crossed: { k: [1.12, 1.15, 1.18, 1.22, 1.26], time: 4 },
  res: { every: 4, stagger: [10, 13, 16, 20, 25], mult: 0.6, r: 300, speed: 760, kb: 120, tier: 2 },
};

// The second version of a skill changes it; it never just makes the numbers bigger.
const TWIN = { mult: 1.3, off: 54, turn: 0.22, back: 0.9 };
const RENDSTEP = { safe: 0.25 };
const BURST = { mult: 2, r: 150, stagger: 8, kb: 260, tier: 3 };
const IMPALE = { time: 1.5, every: 0.25, mult: 0.2, part: 0.6 };
const MAELSTROM = { r: 300, pull: 190 };
const RISE = { id: 'UPROOT', mult: 1.4, range: 140, stagger: 6, kb: 140, tier: 3, launch: true, pips: 2 };

// Plan 17 step 5: the versions of Gravecall and the boss skills. What they do: jobs/versions.js.
const VER = {
  stand: { most: 4, life: 16, hp: 3, dmg: 1.5, taunt: 240, every: 3 },
  pyre: { life: 4, mult: 2, r: 120 },
  back: { t: 1 },
  pounce: { hits: 3, mult: 1.1, gap: 0.12, part: 2 },
  toll2: { delay: 0.8, k: 0.5 },
  still: { r: 200, slow: 0.6, boss: 0.85, time: 4 },
  trip: { life: 6, down: 1.2 },
  cocoon: { hold: 4, k: 1.6, time: 8 },
  walk: { wide: 28, moveK: 0.35 },
  burst: { mult: 6, range: 300, span: 1.1, stagger: 28 },
  quarter: { n: 3, mult: 2.2, range: 175, fan: 0.45, gap: 0.09 },
  hang: { time: 2, stagger: 6, lift: 46 },
  swing: { turn: 2.6, time: 0.45, mult: 2, reach: 70 },
  ret: { delay: 0.6, k: 0.7 },
  orbit: { time: 5, r: 110, spin: 3.2, mult: 0.4, every: 1 },
  volley: { n: 4, mult: 1.3, gap: 0.08, speed: 1300, life: 0.42 },
  // (plan 17 step 8: the five boss skills learned last; jobs/bossskills.js)
  oath2: { most: 1 },
  long: { k: 2 },
  fan: { n: 6, mult: 0.9, span: 0.9 },
  round: { charge: 0.4, mult: 4.5, part: 2.5, speed: 2600, reach: 760 },
  both: { span: Math.PI * 2 },
  feather: { n: 7, span: 1.3, life: 6, mult: 0.6, reach: 330 },
  blossom: { delay: 0.8, k: 0.5 },
  standSh: { k: 0.5, add: 1, most: 3 },
  // Mirror Veil's: Long Veil (time: the stance, answers: how many hits it stops); Veil Break (slow: how much slower
  // what struck him is, boss: a boss, for time seconds)
  veilLong: { time: 2.5, answers: 2 },
  veilBreak: { slow: 0.4, boss: 0.25, time: 3 },
  // Dread Howl's: Call Out (boost: how much harder the shadows' ordered attacks land); Terror (time: how long a
  // stunned one stays marked, burst: what it deals when it dies in that time, r: how far, flee: how fast it runs)
  callOut: { boost: 1.5 },
  terror: { time: 8, burst: 1.5, r: 110, flee: 150 },
  // Skybreaker's: Fissure (a crack runs len units on from where he lands, w wide, at speed); Grounder (up: how high off
  // the floor the slam still reaches, down: how long small enemies it hits stay down)
  fissure: { len: 300, w: 70, mult: 1.5, speed: 1100 },
  grounder: { up: 320, down: 1.5 },
  // Thousand Cuts': Advancing Storm (moveK: how fast he walks while cutting); Final Verse (the last cut: mult)
  storm: { moveK: 0.8 },
  verse: { mult: 3.5 },
  // Ruler's Grasp's: Debris Shield (n stones circle him at r for time seconds, then fly one after another, each mult);
  // Reel (he is pulled to it instead: far, how far, time, how long it takes; mult: the cut as he arrives)
  shield: { n: 3, time: 3, r: 70, mult: 1.6 },
  reel: { far: 420, time: 0.22, mult: 2.5 },
  // Quicksilver's: Overdrive (shorter, time, but dmg more damage); Clean Run (the first hit in a dash is a perfect dodge)
  overdrive: { time: 5, dmg: 0.3 },
  grind: { speed: 170 },
  throwRing: { mult: 2.5, far: 360, speed: 900 },
};

const MUTS = {
  rend: [
    { id: 'A', name: 'Twin Rend', line: 'Throws two crescents that cross. The second one comes back to you.', say: p => [['EACH HIT', sum1(p, TWIN.mult)], ['HITS', 'one from the first, two from the second']] },
    { id: 'B', name: 'Rend Step', line: 'You step through the dark to the first enemy it hits.', say: () => [['UNTOUCHABLE', `${RENDSTEP.safe} s as you arrive`]] },
  ],
  shade: [
    { id: 'A', name: 'Burst Decoy', line: 'The shade you leave behind explodes as it fades.', say: p => [['BURST', `${sum1(p, BURST.mult)}, within ${BURST.r} units`], ['STAGGER', `${BURST.stagger}`]] },
    { id: 'B', name: 'Twin Step', line: 'Holds two charges. Only the second one leaves a shade behind.', say: () => [['CHARGES', `2, one back every ${BLINK.cd} s`]] },
  ],
  vital: [
    { id: 'A', name: 'Vital Chain', line: 'A crit from behind makes it ready again at once, up to twice in 6 s. It still costs mana.', say: () => [['COOLDOWN', 'none after a crit from behind, twice in 6 s']] },
    { id: 'B', name: 'Impale', line: 'Leaves a blade of shade in the wound. It pins small enemies. On a boss it only tears at the part it struck.', say: p => [['SMALL', `${hit1(p, IMPALE.mult)} every ${IMPALE.every} s for ${IMPALE.time} s`], ['BOSS PART', `${hit1(p, IMPALE.part)} every ${IMPALE.every} s for ${IMPALE.time} s`]] },
  ],
  cyclone: [
    { id: 'A', name: 'Whirl', line: 'Drags small enemies in as you spin. Large ones and bosses stay where they are, but take 1 more Stagger a hit.', say: () => [['PULLS FROM', `${MAELSTROM.r} units`]] },
    { id: 'B', name: 'Rising Cyclone', line: 'Ends in an upward cut that throws enemies into the air and fills two pips.', say: p => [['LAST CUT', sum1(p, RISE.mult)], ['STAGGER', `${RISE.stagger}`], ['PIPS', `+${RISE.pips}`]] },
  ],
  grave: [
    { id: 'A', name: 'Last Stand', line: 'Only a few get up, but they are much tougher, stay longer and draw enemies to them.', say: () => [['RAISES', `up to ${VER.stand.most}, for ${VER.stand.life} s`], ['TOUGHER', `${VER.stand.hp}× health, ${VER.stand.dmg}× damage`], ['TAUNT', `enemies within ${VER.stand.taunt} units (not bosses) turn to them, again every ${VER.stand.every} s`]] },
    { id: 'B', name: 'Pyre', line: 'They get up for a moment, then each one bursts into black fire.', say: p => [['LASTS', `${VER.pyre.life} s`], ['BURST', `${hit1(p, VER.pyre.mult)} each, within ${VER.pyre.r} units`]] },
  ],
  lunge: [
    { id: 'A', name: 'Double Back', line: 'Press it again soon after to lunge straight back the way you came. The second lunge is free.', say: () => [['AGAIN', `within ${VER.back.t} s`]] },
    { id: 'B', name: 'Pounce', line: 'It stops on the first large enemy or boss it reaches and mauls it. Strong on parts.', say: p => [['MAUL', `${VER.pounce.hits} hits of ${hit1(p, VER.pounce.mult)}`], ['PARTS', `${VER.pounce.part}× wear`]] },
  ],
  toll: [
    { id: 'A', name: 'Second Toll', line: 'A second, weaker ring follows the first from the same spot.', say: p => [['SECOND RING', `${hit1(p, KNELL.mult * VER.toll2.k)}, ${VER.toll2.delay} s later`]] },
    { id: 'B', name: 'Stilled Bell', line: 'No ring. Everything near you slows down, attacks and all.', say: () => [['REACH', `${VER.still.r} units`], ['SLOWER', `${Math.round((1 - VER.still.slow) * 100)}% for ${VER.still.time} s, bosses ${Math.round((1 - VER.still.boss) * 100)}%`]] },
  ],
  trap: [
    { id: 'A', name: 'Tripwire', line: 'A line of web between you and the cursor instead of a circle. What crosses it is cut and falls.', say: () => [['LASTS', `${VER.trip.life} s`], ['SMALL ONES', `held for ${VER.trip.down} s`]] },
    { id: 'B', name: 'Cocoon', line: 'It catches one enemy only, and holds it longer. Your next heavy attack on it hits much harder.', say: () => [['HELD', `${VER.cocoon.hold} s (small enemies)`], ['NEXT HEAVY', `+${Math.round((VER.cocoon.k - 1) * 100)}%, within ${VER.cocoon.time} s`]] },
  ],
  outcry: [
    { id: 'A', name: 'Walking Beam', line: 'Half as wide, but you can walk slowly while it sweeps.', say: () => [['WIDTH', `${VER.walk.wide * 2} units`], ['MOVING', `${Math.round(VER.walk.moveK * 100)}% speed`]] },
    { id: 'B', name: 'Burst', line: 'No sweep. Everything you gathered goes out at once in a short cone and knocks enemies down.', say: p => [['DAMAGE', sum1(p, VER.burst.mult)], ['REACH', `${VER.burst.range} units`], ['STAGGER', `${VER.burst.stagger}`]] },
  ],
  headsman: [
    { id: 'A', name: 'Stay the Blade', line: 'Hold the key to keep the blade raised as long as you like. Brought down on a blue flash, it counters.', say: () => [['HOLD', 'for as long as the key is held'], ['COUNTERS', 'yes']] },
    { id: 'B', name: 'Quartering', line: 'Three shorter cleaves in a fan instead of one long one. No extra wear on parts.', say: p => [['EACH CLEAVE', sum1(p, VER.quarter.mult)], ['REACH', `${VER.quarter.range} units`]] },
  ],
  gallows: [
    { id: 'A', name: 'Hang', line: 'A small enemy is hung up in the air. A big one or a boss is held on the line and takes Stagger while it holds.', say: () => [['HANGS', `${VER.hang.time} s`], ['BOSS', `${VER.hang.stagger} Stagger a second`]] },
    { id: 'B', name: 'Swing', line: 'The hook bites the floor at the cursor and swings you round it, closing in, cutting everything you pass.', say: p => [['EACH CUT', sum1(p, GALLOWS.mult * VER.swing.mult)], ['UNTOUCHABLE', 'while you swing']] },
  ],
  moonline: [
    { id: 'A', name: 'Return', line: 'A moment later you come back along the line, cutting again.', say: p => [['SECOND CUT', `${hit1(p, MOONLINE.mult * VER.ret.k)}, ${VER.ret.delay} s later`]] },
    { id: 'B', name: 'Eclipse Line', line: 'You stay where you are. The cut goes down the line alone.', say: () => [['REACH', `${MOONLINE.move} units`], ['UNTOUCHABLE', 'no']] },
  ],
  foursword: [
    { id: 'A', name: 'Orbit', line: 'The four swords stay and circle you, each cutting what it touches.', say: p => [['LASTS', `${VER.orbit.time} s`], ['EACH CUT', `${hit1(p, VER.orbit.mult)}, once a second for each sword`]] },
    { id: 'B', name: 'Volley', line: 'The four swords fly at the cursor one after another, through everything.', say: p => [['EACH SWORD', sum1(p, VER.volley.mult)]] },
  ],
  odraw: [
    { id: 'A', name: 'Second Oath', line: 'When it stops a hit (a hit that lands within 0.15 s of pressing it) or counters a boss, it is ready again at once.', say: () => [['COOLDOWN', 'none after a counter or an answer']] },
    { id: 'B', name: 'Long Draw', line: 'Twice as far, through everything, but it cannot counter, and a hit as you press it still hurts.', say: () => [['REACH', `${ODRAW.move * VER.long.k} units`], ['COUNTERS', 'no']] },
  ],
  deadaim: [
    { id: 'A', name: 'Fan', line: 'Six shots at once, spread across a cone.', say: p => [['EACH SHOT', sum1(p, VER.fan.mult)], ['SHOTS', `${VER.fan.n}`]] },
    { id: 'B', name: 'One Round', line: 'One charged shot that goes through everything and wears down the part it hits.', say: p => [['DAMAGE', sum1(p, VER.round.mult)], ['PARTS', `${VER.round.part} times the wear`], ['CHARGE', `${VER.round.charge} s`]] },
  ],
  bloodwing: [
    { id: 'A', name: 'Both Wings', line: 'Both wings open and sweep all the way round you. You stay where you are.', say: () => [['REACH', `${BLOODW.range} units all round`]] },
    { id: 'B', name: 'Feathers', line: 'The wing throws a spread of feathers that stick in what they hit. A heavy attack on that enemy bursts them.', say: p => [['FEATHERS', `${VER.feather.n}, they stay ${VER.feather.life} s`], ['EACH BURST', sum1(p, VER.feather.mult)]] },
  ],
  sheathe: [
    { id: 'A', name: 'Blossom', line: 'The draw leaves its cut hanging in the air, and it strikes again a moment later.', say: () => [['AGAIN', `${Math.round(VER.blossom.k * 100)}% of the draw, ${VER.blossom.delay} s later`]] },
    { id: 'B', name: 'Standing Sheath', line: 'While sheathed, hits on you are halved, and each one makes the draw stronger.', say: () => [['HITS', `${Math.round(VER.standSh.k * 100)}% damage while sheathed`], ['EACH HIT TAKEN', `+${VER.standSh.add}x to the draw, +${VER.standSh.most}x at most`]] },
  ],
  veil: [
    { id: 'A', name: 'Long Veil', line: `The stance lasts ${VER.veilLong.time} s and stops ${VER.veilLong.answers} hits, answering each one.`, say: () => [['STANCE', `${VER.veilLong.time} s`], ['HITS STOPPED', `${VER.veilLong.answers}`]] },
    { id: 'B', name: 'Veil Break', line: `When it stops a hit, whatever struck you moves and attacks ${Math.round(VER.veilBreak.slow * 100)}% slower for ${VER.veilBreak.time} s (a boss ${Math.round(VER.veilBreak.boss * 100)}% slower).`, say: () => [['SLOWED', `${Math.round(VER.veilBreak.slow * 100)}% for ${VER.veilBreak.time} s, a boss ${Math.round(VER.veilBreak.boss * 100)}%`]] },
  ],
  howl: [
    { id: 'A', name: 'Call Out', line: `Every shadow you have out attacks at once: the boss if the howl reached it, otherwise the nearest enemy it reached. Those attacks deal ${Math.round((VER.callOut.boost - 1) * 100)}% more.`, say: () => [['SHADOWS', `attack at once, +${Math.round((VER.callOut.boost - 1) * 100)}% damage`]] },
    { id: 'B', name: 'Terror', line: `Small enemies it stuns run away from you instead of standing still. If one dies within ${VER.terror.time} s, it bursts and hits enemies within ${VER.terror.r} units.`, say: p => [['BURST', `${hit1(p, VER.terror.burst)} to enemies within ${VER.terror.r} units, if it dies within ${VER.terror.time} s`]] },
  ],
  sky: [
    { id: 'A', name: 'Fissure', line: `The slam also sends a crack ${VER.fissure.len} units on the way you leapt. It hits everything it runs under.`, say: p => [['CRACK', `${hit1(p, VER.fissure.mult)}, ${VER.fissure.len} units long, ${VER.fissure.w} wide`]] },
    { id: 'B', name: 'Grounder', line: `The slam also hits enemies up to ${VER.grounder.up} units off the floor, and knocks small enemies it hits down for ${VER.grounder.down} s.`, say: () => [['REACH UP', `${VER.grounder.up} units`], ['KNOCKED DOWN', `small enemies, ${VER.grounder.down} s`]] },
  ],
  cuts: [
    { id: 'A', name: 'Advancing Storm', line: `You can walk at ${Math.round(VER.storm.moveK * 100)}% speed while you cut.`, say: () => [['MOVING', `${Math.round(VER.storm.moveK * 100)}% speed`]] },
    { id: 'B', name: 'Final Verse', line: `The last cut deals more, and if a boss is flashing blue as it lands, it counts as a counter.`, say: p => [['LAST CUT', hit1(p, VER.verse.mult)], ['COUNTERS', 'on a blue flash']] },
  ],
  grasp: [
    { id: 'A', name: 'Debris Shield', line: `Tear ${VER.shield.n} stones out of the floor instead. They circle you for ${VER.shield.time} s, destroying enemy shots that touch them, then fly at the cursor one after another. Press it again to throw them sooner.`, say: p => [['EACH STONE', hit1(p, VER.shield.mult)], ['CIRCLING', `${VER.shield.time} s, destroying enemy shots (not large ones)`]] },
    { id: 'B', name: 'Reel', line: `Instead of throwing, you are pulled up to ${VER.reel.far} units to the enemy nearest the cursor, and cut it as you arrive. With no enemy there, you are pulled toward the cursor. Nothing hits you on the way.`, say: p => [['CUT', hit1(p, VER.reel.mult)], ['PULL', `up to ${VER.reel.far} units`]] },
  ],
  quick: [
    { id: 'A', name: 'Overdrive', get line() { return `It lasts ${VER.overdrive.time} s instead of ${QUICK.time} s, but you also deal ${Math.round(VER.overdrive.dmg * 100)}% more damage.`; }, say: () => [['TIME', `${VER.overdrive.time} s`], ['DAMAGE', `+${Math.round(VER.overdrive.dmg * 100)}%`]] },
    { id: 'B', name: 'Clean Run', line: 'The first hit that lands on you during a dash while it lasts counts as a perfect dodge, however late in the dash.', say: () => [['PERFECT DODGE', 'the first hit in a dash, once']] },
  ],
  millstone: [
    { id: 'A', name: 'Grind', line: 'The ring leaves you and follows the cursor slowly.', say: () => [['SPEED', `${VER.grind.speed} units a second`]] },
    { id: 'B', name: 'Throw', line: 'It ends by flinging the ring outward as one wide cut.', say: p => [['LAST CUT', sum1(p, VER.throwRing.mult)], ['REACH', `${VER.throwRing.far} units`]] },
  ],
};

// How many points must already be in a branch for each ring of it: the last is the keystone.
const RING_NEED = [0, 2, 4, 6, 8];

// Nodes: [id, name, ring, what it does]. kind: node, socket (a skill's two versions), notable, key.
// Branches that aren't open yet can be read but not learned.
const T_ = (id, name, ring, say, o = {}) => ({ id, name, ring, say: typeof say === 'string' ? () => say : say, kind: ring === 3 ? 'notable' : ring === 4 ? 'key' : 'node', ...o });
const S_ = (id, skill, name, ring) => ({ id, name, ring, kind: 'socket', skill, say: () => `Opens both versions of ${name}. Use one at a time, and change it here or under Skills whenever you like.` });

const BRANCHES = {
  // Sovereign (docs/plan/17 section 5.4, step 14). What they do: jobs/sovereign.js; numbers: SV.
  sovereign: { name: 'Sovereign', line: 'The army', col: '#b49cff', open: true, nodes: [
    T_('roster1', 'Deep Roster', 0, '+1 Command point.'),
    T_('kin', 'Kinship', 0, () => `Your lead shadow's Aspect is ${Math.round((SV.kin - 1) * 100)}% stronger (3x its Aspect in all, instead of 2x).`),
    T_('order', 'Standing Order', 0, () => `Shadows you send at an enemy with a tap of Command keep to it until it dies, and deal ${Math.round((SV.order - 1) * 100)}% more damage to it.`),
    T_('fury', 'Shared Fury', 1, () => `A heavy attack that spends four pips or more sends every shadow at what it hit, at ${SV.fury}x damage for their next attack.`),
    T_('rearise', 'Rearise', 1, () => `Fallen shadows re-form by themselves in ${SV.rearise} s instead of ${REFORM_TIME} s, and re-forming one by hand costs no mana.`),
    T_('quick', 'Quick Call', 1, () => `The Pair bar fills ${Math.round((SV.quick - 1) * 100)}% faster.`),
    T_('ranks', 'Close Ranks', 2, () => `Shadows within ${SV.ranks.r} units of you deal ${Math.round((SV.ranks.k - 1) * 100)}% more damage.`),
    T_('exchange', 'Shadow Exchange', 2, () => `Tap Command while it is cooling down to swap places with your lead shadow. You can't be hit for ${SV.exchange.safe} s as you do. Once every ${SV.exchange.cd} s.`),
    T_('second', 'Second Aspect', 2, () => `The boss shadow with the highest grade that you own but have not deployed also gives its Aspect, at half.`),
    T_('encore', 'Encore', 2, () => `For ${SV.encore} s after a pair skill, signatures cost no Authority.`),
    T_('first', 'First Command', 3, () => `The first signature in each fight costs no Authority, and every signature that hits a boss adds ${SV.first} Stagger.`),
    T_('legion', 'Legion', 4, 'You have two more points of Command.'),
  ] },
  phantom: { name: 'Phantom', line: 'Dodging, position and crits', col: '#8ff0ff', open: true, nodes: [
    T_('keen', 'Flank', 0, () => `Hits from an enemy's side get the +${BACK.crit * 100}% crit chance of hits from behind (not the extra damage).`),
    T_('slip', 'Slipstream', 0, () => `Dashing through an enemy marks it for ${TN.slip} s. Your next hit on it counts as from behind, wherever you stand. Enemies that block still block it.`),
    T_('answer', 'Answer', 0, () => `A counter gives you a pip, and your next attack winds up ${Math.round(TN.answer * 100)}% faster.`),
    T_('wind', 'Late Step', 1, () => `A dash hit in the last ${TN.late.t} s of its dodge, just too late for a perfect dodge, still gives the dash charge back, +${TN.late.mp} mana, half the Authority and ${TN.late.counter} s of OPENING (every hit crits). No slow motion, and no talents that need a perfect dodge.`),
    T_('ghost', 'Ghost Walk', 1, () => `After a perfect dodge, enemies lose you for ${TN.ghost} s. They turn to your shadows, or to where you were standing.`),
    T_('read', 'Read', 1, () => `Each counter you land in a fight gives you ${TN.read.k} s longer to counter, up to ${TN.read.most} s more.`),
    T_('twin', 'Twin Riposte', 2, () => `One perfect dodge readies two Ripostes. The second must also start within ${RIPOSTE.window} s.`),
    T_('blink', 'Blink Strike', 2, p => `Hold left click as you dash to cut through everything in your way: ${p.atkP} attack × ${TN.blink.mult} = ${Math.round(p.atkP * TN.blink.mult)}. It keeps your chain and fills a pip.`),
    T_('predator', 'Predator', 2, () => `Hit the same side of an enemy, or the same part of a boss, ${TN.predator.hits} times in a row to expose it. Your hits there always crit for ${TN.predator.time} s. The same enemy can't be exposed again for ${TN.predator.rest} s after that.`),
    T_('backstep', 'Backstep', 2, () => `Dashing straight away from a nearby enemy cuts it as you go (${Math.round(TN.backstep * 100)}% of your attack) and keeps you facing it.`),
    T_('tempo', 'Deadly Tempo', 3, () => `Each perfect dodge or counter makes you move and attack ${TN.tempo.k * 100}% faster, up to ${TN.tempo.most} times. Being hit, or leaving the room, ends it.`),
    T_('after', 'Afterimage', 4, () => `A perfect dodge leaves a shade of you for ${TN.after.life} s. It appears across from you and repeats your next ${TN.after.hits} light attacks, heavy attacks or Ripostes for ${TN.after.k * 100}% of their normal damage. It can't crit or break parts, and enemies ignore it.`),
  ] },
  // Umbra and Vessel (docs/plan/17 sections 5.5 and 5.6, step 10). What they do: jobs/umbra-vessel.js; numbers: UV.
  umbra: { name: 'Umbra', line: 'Skills and mana', col: '#6a8cff', open: true, nodes: [
    T_('well', 'Deep Well', 0, () => `Mana comes back ${UV.well}× as fast while you are not attacking.`),
    T_('overflow', 'Overflow', 0, () => `Mana you gain while your mana is full becomes Authority: ${UV.overflow} Authority for each point of mana.`),
    T_('long', 'Long Shadow', 0, () => `Skills that travel go ${Math.round((UV.long - 1) * 100)}% further: Umbral Rend, Alpha Lunge, Gallows Hook, Moonline and Oathless Draw.`),
    T_('echo', 'Echo Cast', 1, p => `After a skill, your next light attack also throws a small shadow crescent: ${p.atkP} attack × ${UV.echo.k} = ${Math.round(p.atkP * UV.echo.k)}.`),
    T_('sigil', 'Sigil', 1, () => `Each skill leaves a sigil on the floor for ${UV.sigil.life} s. While you stand in it you gain ${UV.sigil.mp} mana a second.`),
    T_('cold', 'Cold Cast', 1, () => `A skill used within ${UV.cold.t} s of a perfect dodge or a counter costs half its mana.`),
    T_('chainSp', 'Spell Chain', 2, () => `Use ${UV.chain} different skills in a row and the first one's cooldown ends at once.`),
    T_('ublade', 'Umbral Blade', 2, p => `Each time you have spent ${UV.ublade.spend} mana on skills, your light attacks also throw a short slash for ${UV.ublade.time} s: ${p.atkP} attack × ${UV.ublade.k} = ${Math.round(p.atkP * UV.ublade.k)}.`),
    T_('burn', 'Chain Burn', 2, () => 'A skill used at four pips or more spends all your pips instead of mana. Used while a boss is flashing blue, its hits count as a counter.'),
    T_('twinVer', 'Twin Versions', 2, () => `Gives the skills listed here a third choice, BOTH, which uses both of their versions at once: ${TWINABLE.map(id => (BRANCHES.skills.nodes.find(n => n.skill === id) || { name: id }).name).join(', ')}. Pick it under the skill's socket. One skill at a time.`),
    T_('seal5', 'Fifth Seal', 3, () => `A fifth skill slot, on ${typeof Bind !== 'undefined' ? Bind.label('skill5') : 'V'}. Fill it at home, under SKILLS.`),
    T_('price', 'Blood Price', 4, () => `Skills cost health instead of mana: ${UV.price.hp} health for each point of mana they would cost (never your last point). Each skill hit heals you for ${Math.round(UV.price.heal * 100)}% of its damage.`),
  ] },
  vessel: { name: 'Vessel', line: 'Survival, risk and items', col: '#ff8a6a', open: true, nodes: [
    T_('hardy', 'Hardy', 0, () => `The first hit you take in each room, and in each phase of a boss, deals ${Math.round((1 - UV.hardy) * 100)}% less.`),
    T_('devour', 'Devour', 0, () => `Killing a small enemy with a heavy attack restores ${Math.round(UV.devour * 100)}% of your health.`),
    T_('scar', 'Scar Tissue', 0, () => `After you are hit, you take ${Math.round(UV.scar.k * 100)}% less damage for ${UV.scar.time} s.`),
    T_('stone', 'Stoneblood', 1, "While you wind up a heavy attack, hits still hurt but can't push you, make you reel or knock you down."),
    T_('rally', 'Blood Back', 1, () => `For ${UV.rally.time} s after you are hit, each hit you land wins back health: ${Math.round(UV.rally.k * 100)}% of the damage it deals, up to what that hit took.`),
    T_('grit', 'Grit', 1, () => `While you are STEADY (just after getting up), you take ${Math.round(UV.grit * 100)}% less damage.`),
    T_('alch', 'Field Alchemy', 2, () => `+1 potion. A potion also heals every shadow within ${UV.alch.r} units of you for ${Math.round(UV.alch.k * 100)}% of its health.`),
    T_('charge', 'Break Charges', 2, () => `Heavy attacks that spend four pips or more wear a boss's parts down ${UV.charge}× as fast.`),
    T_('iron', 'Iron Will', 2, () => `Once each fight, a hit that would kill you leaves you at 1 health instead and throws back every enemy within ${UV.iron.r} units.`),
    T_('gasp', 'Last Gasp', 2, () => `Below ${Math.round(UV.gasp.at * 100)}% health, potions heal ${UV.gasp.k}× as much.`),
    T_('berserk', 'Berserk', 3, () => `Below ${Math.round(UV.berserk.at * 100)}% health you move and attack ${Math.round(UV.berserk.spd * 100)}% faster and gain Authority ${UV.berserk.auth}× as fast.`),
    T_('lone', 'Lone Monarch', 4, () => `With none of your shadows standing in a fight, each point of your Command gives you ${Math.round(UV.lone.dmg * 100)}% more damage and ${Math.round(UV.lone.taken * 100)}% less damage taken. With no shadows deployed, you also get the Aspect of one boss shadow you pick here, at its grade (not doubled).`),
  ] },
  blade: { name: 'Blade', line: 'Light and heavy attacks', col: '#ffd75a', open: true, nodes: [
    T_('whet', 'Honed', 0, () => `Every ${['', '', 'second', 'third', 'fourth'][TN.honed.every]} light attack in a row on the same enemy deals ${Math.round(TN.honed.k * 100)}% more. Hitting something else, or a heavy attack, starts the count again.`),
    T_('moving', 'Moving Edge', 0, () => `You move at ${TN.moving * 100}% speed during light attacks, up from 60%.`),
    T_('launcher', 'Launcher', 1, () => `Rising Fang can launch armoured enemies, though not the largest. Your light attacks hold up anything in the air for longer and deal +${Math.round((TN.launcher.dmg - 1) * 100)}% damage to it. On a boss, which can't be launched, your launching attack deals ${TN.launcher.boss}× Stagger instead.`),
    T_('charged', 'Charged Edge', 0, () => `Hold the heavy attack as it winds up, for up to ${TN.charged.most} s, to charge it: up to ${Math.round(TN.charged.k * 100)}% more damage and Stagger.`),
    T_('roll', 'Rolling Edge', 1, () => `You can follow any heavy attack with a light attack twice as soon. That light attack is the ${['first', 'second', 'third', 'fourth'][TN.roll.pips]} of a chain, so you are at ${TN.roll.pips + 1} pips after it.`),
    T_('cross', 'Cross Cut', 1, () => `Press light attack just as a heavy attack lands (within ${TN.cross.t} s) to cross it at once with a second cut: ${Math.round(TN.cross.k * 100)}% of your attack.`),
    T_('fifth', 'Fifth Strike', 2, p => `Your chain gains a fifth light attack. At five pips your heavy attack is Severance, a dash that cuts everything in its path a moment later: ${p.atkP} attack × ${SEVER.mult} = ${Math.round(p.atkP * SEVER.mult)}, ${SEVER.stagger} Stagger. You can't be hit during the dash.`),
    T_('aftercut', 'Aftercut', 2, () => `After a heavy attack at four pips or more lands, the same cut strikes again ${TN.aftercut.delay} s later for ${TN.aftercut.k * 100}% damage.`),
    T_('reach', 'Reaper\'s Reach', 2, p => `When a heavy attack kills, breaks a boss's part or knocks a boss down, a crescent flies on from it: ${p.atkP} attack × ${TN.reach.mult} = ${Math.round(p.atkP * TN.reach.mult)} to everything in its path.`),
    T_('whetstone', 'Whetstone Turn', 2, () => `A heavy attack with no pips, started within ${TN.whetstone} s of a dash, gives you two pips.`),
    T_('rhythm', 'Heavy Rhythm', 3, () => `Land ${TN.rhythm} different heavy attacks in a row to ready a Flourish. With fewer than four pips, your next heavy attack becomes your four-pip heavy attack and spends none. A Flourish doesn't count towards the next one.`),
    T_('unbroken', 'Unbroken Chain', 4, () => `Your pips never fade while a fight goes on, and dashing never clears them. At full pips, light attacks go on as the last light attack of your chain until you spend the pips on a heavy attack.`),
  ] },
  // The Path trees (docs/plan/17 section 5.7): one for each job, shown only to the hunter who walks it. Changing path
  // moves each point to the talent in the same place on the other tree (jobs/jobs.js). What they do: jobs/powers.js.
  gloam: { name: 'Gloamblade', line: 'Motes and the shadow arm', col: '#9a7cff', open: true, job: 'gloam', nodes: [
    T_('gEmber', 'Ember Step', 0, () => `With 3 motes or more, your dash leaves a line of black fire. It burns enemies in it for ${Math.round(PATHK.black * 100)}% of your attack each half second, for 2 s.`),
    T_('gArm', 'Long Arm', 0, 'Grasp (your second light attack) drags large enemies a short way too, and pulls you to a boss.'),
    T_('gBlack', 'Black Fire', 1, () => `A heavy attack that spends 3 motes or more leaves black fire on the floor for 3 s. It burns enemies in it for ${Math.round(PATHK.black * 100)}% of your attack each half second.`),
    T_('gAnswer', 'The Arm Answers', 1, 'The shadow arm lashes back when you counter, as it does on a perfect dodge.'),
    T_('gTwin', 'Shadow Twin', 2, () => `While Kindled (at full motes), every third light attack is cut again by the shadow arm a moment later, for ${Math.round(PATHK.twin * 100)}% of its damage.`),
    T_('gSixth', 'Sixth Mote', 2, "You can hold six motes. A heavy attack that spends six can't be interrupted."),
    T_('gTide', 'Gloam Tide', 3, 'Gloam Rising and Eclipse pull small enemies in before they throw them.'),
    T_('gSun', 'Black Sun', 3, () => `Spending five motes or more starts ${PATHK.sun} s where every hit adds two motes.`, { kind: 'key' }),
  ] },
  mourn: { name: 'Mourncaller', line: 'Threads and the wraith', col: '#d6c8f0', open: true, job: 'mourn', nodes: [
    T_('mPuppet', 'Puppet String', 0, () => `A small threaded enemy that dies rises as your shadow for ${PATHK.puppet} s. At most ${PATHK.puppetMost} at once.`),
    T_('mKept', 'Kept Wraith', 0, 'With no shadow standing, the wraith also strikes with every fourth light attack.'),
    T_('mTug', 'Tug', 1, 'Return (your second light attack) pulls threaded enemies twice as hard.'),
    T_('mLast', 'Last Words', 1, 'When a threaded enemy dies, its thread jumps to the nearest enemy, with all its knots.'),
    T_('mPall', 'Pallbearers', 2, 'Reaping Order sends the wraith as well as your shadows.'),
    T_('mKnot', 'Knot', 2, () => `An enemy threaded three times is knotted: held for 1 s (a boss takes ${PATHK.knot} Stagger instead). Once every ${PATHK.knotGap} s on each enemy.`),
    T_('mMourn', 'Mourning', 3, () => `When one of your shadows falls, you attack ${Math.round(PATHK.mourn * 100)}% faster for 6 s.`),
    T_('mCortege', 'Cortege', 3, 'Your shadows never stray more than 300 units from you, and their hits on threaded enemies fill your pips.', { kind: 'key' }),
  ] },
  // Tempering (docs/plan/17, the user's 'general tree of mixed bonuses'): anything that fits no branch
  tempering: { name: 'Tempering', line: 'Parts, footing, gear and gates', col: '#e8a04a', open: true, nodes: [
    T_('tSunder', 'Sunder', 0, () => `+${Math.round(TN.sunder * 100)}% damage to the parts of bosses. Only hits aimed at a part wear it down.`),
    T_('tFoot1', 'Sure Footing', 0, () => `STEADY (after you get up, you can't be knocked down) lasts ${Math.round(TN.footing * 100)}% longer, and GET UP is ready ${Math.round((1 - 1 / (1 + TN.footing)) * 100)}% sooner.`),
    T_('tPockets', 'Deep Pockets', 0, 'You carry one more potion.'),
    T_('tFoot2', 'Surer Footing', 1, () => `STEADY lasts another ${Math.round(TN.footing * 100)}% longer, and GET UP is ready ${Math.round((1 - 1 / (1 + 2 * TN.footing)) * 100)}% sooner in all.`),
    T_('tSalt', 'Salt Nose', 1, () => `+${Math.round((TN.salt - 1) * 100)}% Grave Salt from everything.`),
    T_('tTrophy', 'Trophy Hunter', 2, () => `+${Math.round(TN.trophy * 100)}% damage to a boss for each of its parts you have broken.`),
    T_('tHands', 'Steady Hands', 2, () => `Potions heal ${Math.round((TN.hands - 1) * 100)}% more.`),
    T_('tTempered', 'Tempered', 3, '+2 to every stat.', { kind: 'key' }),
  ] },
  // the versions of each skill: one talent opens both, with no row rule (docs/plan/17 section 5.8)
  skills: { name: 'Skills', line: 'Two more versions of each skill', col: '#6ac8ff', open: true, nodes: [
    S_('sRend', 'rend', 'Umbral Rend', 0), S_('sShade', 'shade', 'Shade Step', 0), S_('sVital', 'vital', 'Vital Thrust', 0), S_('sCyclone', 'cyclone', 'Cyclone Cut', 0),
    S_('sGrave', 'grave', 'Gravecall', 0), S_('sLunge', 'lunge', 'Alpha Lunge', 0), S_('sToll', 'toll', 'Toll', 0), S_('sTrap', 'trap', 'Web Trap', 0), S_('sOutcry', 'outcry', 'Outcry', 0),
    S_('sHeadsman', 'headsman', 'Headsman', 0), S_('sGallows', 'gallows', 'Gallows Hook', 0), S_('sMoonline', 'moonline', 'Moonline', 0), S_('sFoursword', 'foursword', 'Four Swords', 0),
    S_('sVeil', 'veil', 'Mirror Veil', 0), S_('sHowl', 'howl', 'Dread Howl', 0), S_('sSky', 'sky', 'Skybreaker', 0), S_('sCuts', 'cuts', 'Thousand Cuts', 0), S_('sGrasp', 'grasp', "Ruler's Grasp", 0), S_('sQuick', 'quick', 'Quicksilver', 0),
    S_('sDraw', 'odraw', 'Oathless Draw', 0), S_('sAim', 'deadaim', 'Dead Aim', 0), S_('sWing', 'bloodwing', 'Blood Wing', 0), S_('sSheathe', 'sheathe', 'Sheathe', 0), S_('sMill', 'millstone', 'Millstone', 0),
  ] },
};
// (numbers the Sovereign talents use: jobs/sovereign.js)
const SV = { kin: 1.5, order: 1.15, fury: 1.5, rearise: 10, quick: 1.3, ranks: { r: 260, k: 1.2 }, exchange: { safe: 0.3, cd: 8 }, encore: 6, first: 20 };
const REFORM_TIME = 20;
// (numbers the Umbra and Vessel talents use: jobs/umbra-vessel.js)
const UV = {
  well: 2, overflow: 0.5, long: 1.25,
  echo: { k: 0.6, speed: 820, life: 0.38 },
  sigil: { r: 64, life: 5, mp: 8 },
  cold: { t: 0.5, k: 0.5 },
  chain: 3,
  ublade: { spend: 50, time: 6, k: 0.4, speed: 760, life: 0.24 },
  price: { hp: 0.4, heal: 0.2 },
  hardy: 0.5, devour: 0.04, scar: { k: 0.2, time: 3 }, grit: 0.25,
  rally: { time: 3, k: 0.12 },
  iron: { r: 220, kb: 420 },
  alch: { r: 300, k: 0.4 },
  charge: 2,
  gasp: { at: 0.25, k: 2 },
  berserk: { at: 0.35, spd: 0.15, auth: 2 },
  lone: { dmg: 0.04, taken: 0.02 },
};
// Skills whose two versions can run at once (Twin Versions)
const TWINABLE = ['rend', 'shade', 'vital', 'cyclone', 'cuts', 'quick', 'sheathe'];
// (numbers the Path talents use; jobs/powers.js reads them too)
const PATHK = { black: 0.3, twin: 0.6, sun: 5, puppet: 8, puppetMost: 3, knot: 8, knotGap: 8, mourn: 0.2 };

// Lines outside the branches (none now: Sunder and Footing are in Tempering).
const LINES = {};

// The ring of shadow sockets: one for each boss whose shadow has one. The rest stay unnamed until they are in the game.
const owned_ = type => G.save.shadows.find(s => s.type === type);
const gradeOf = type => (owned_(type) || { grade: 0 }).grade;
const gradeOfAny = types => Math.max(...types.map(gradeOf));
const RING = [
  { id: 'rWolf', boss: 'ashfang', name: 'Pack Hunter', say: () => { const k = TN.wolf.k[gradeOf('ashfang')]; return `Your dash sends a wolf of shade ahead, which bites the first enemy it reaches for ${Math.round(k * 100)}% of Ashfang's damage${owned_('ashfang') ? `: ${Math.round(wolfBite() * 10) / 10}` : ''}. A higher grade makes it stronger.`; } },
  { id: 'r0' },
  { id: 'rResonance', boss: 'bell', name: 'Resonance', say: p => { const R = TN.res, k = R.stagger[gradeOf('bell')]; return `Every fourth heavy attack that lands sends out a ring: ${k} Stagger and ${Math.round(p.atkP * R.mult)} damage to everything within ${R.r} units. A higher grade adds more Stagger.`; } },
  { id: 'rSilk', boss: 'matron', name: 'Silkstep', say: () => { const S = TN.silk, g = gradeOf('matron'); return `A perfect dodge leaves a web where you were for ${S.life} s. Small and large enemies on it are ${Math.round((1 - S.slow[g]) * 100)}% slower, attacks and all. A boss on it takes ${S.stagger[g]} Stagger a second instead. A higher grade makes both stronger.`; } },
  ...Array(2).fill(0).map((q, i) => ({ id: 'r' + (i + 2) })),
  { id: 'rMirror', boss: 'vael', name: 'Mirror', say: p => { const k = TN.mirror.k[gradeOf('vael')]; return `Your Riposte hits twice. The second hit deals ${Math.round(k * 100)}% of its damage: ${Math.round(p.atkP * RIPOSTE.mult * BACK.dmg * k)}, plus any perfect dodge bonus. A higher grade makes it stronger.`; } },
  ...Array(3).fill(0).map((q, i) => ({ id: 'r' + (i + 5) })),
  // (the ten above are spoken for, so his is on its own: spot is where, in degrees and distance)
  { id: 'rHold', boss: 'thole', name: 'Hold Fast', say: () => `Bosses you stagger stay down for ${TN.hold[gradeOf('thole')]} s longer, and so does anything you knock down. A higher grade adds more.` },
  // (one for the pair: either brother's shadow opens it, and the better grade of the two counts)
  { id: 'rSentence', boss: 'twins', shadows: ['twinHale', 'twinHollow'], need: 'Hale or Hollow', name: 'Sentence', say: () => `Your heavy attacks wear a boss's parts down ${Math.round((TN.sentence[gradeOfAny(['twinHale', 'twinHollow'])] - 1) * 100)}% faster while it is staggered. A higher grade adds more.` },
  // (Vorn's shadow is kind 'vorn': KITS.demon is his own art)
  { id: 'rCrossed', boss: 'demon', shadows: ['vorn'], need: 'Vorn', name: 'Crossed Blades', say: () => { const C = TN.crossed; return `When you counter a boss, it takes ${Math.round((C.k[gradeOf('vorn')] - 1) * 100)}% more damage from you for ${C.time} s. A higher grade adds more.`; } },
].map(n => ({ ring: 0, kind: 'shadow', ...n }));

const TALENTS = {};
for (const b in BRANCHES) for (const n of BRANCHES[b].nodes) { n.branch = b; TALENTS[n.id] = n; }
for (const l in LINES) for (const n of LINES[l].nodes) { n.line = l; TALENTS[n.id] = n; }
for (const n of RING) TALENTS[n.id] = n;
// the branch or line it belongs to
const talentHome = n => (n.line ? LINES[n.line] : BRANCHES[n.branch]);

// ---------------------------------------------------------------- points and rules

// There is no throne to sit on until Ashfang has fallen once.
const throneOpen = s => s.clears > 0;
// Two for each level up to level 20 and one for each level after it (the user, 2026-12-08: a strong start, so he kills
// things faster), and one for each boss whose feats are all done.
const TP_EARLY = { upTo: 20, each: 2 };
const levelPoints = level => { const L = Math.max(1, level), e = Math.min(L, TP_EARLY.upTo) - 1; return e * TP_EARLY.each + Math.max(0, L - TP_EARLY.upTo); };
const featBosses = () => [...new Set(FEATS.map(f => f.boss || 'ashfang'))];
const allFeats = (s, type) => featsOf(type).every(f => s.feats[f.id]);
const talentPoints = s => levelPoints(s.level) + featBosses().filter(type => allFeats(s, type)).length;
const talentsSpent = s => Object.keys(s.talents).length;
const talentsLeft = s => talentPoints(s) - talentsSpent(s);
const inBranch = (have, b) => BRANCHES[b].nodes.filter(n => have[n.id]).length;

// Whether he has a talent. Called many times a step, so it does almost nothing.
const tal = id => G.save.talents[id] === true;
// How much longer something stays down.
const holdFast = (small) => (tal('rHold') ? TN.hold[gradeOf('thole')] : 0) + (typeof blockHold === 'function' ? blockHold(!small) : 0);   // (+ The Block, Hale's bond: boss/twins-shadow.js)
// How much harder his hits are on a boss's parts.
const sunderK = () => 1 + (tal('tSunder') ? TN.sunder : 0);
// Sentence: his heavy attacks on a staggered boss wear its parts down faster (player.js says when a heavy attack is landing)
const sentenceK = (b, name) => (tal('rSentence') && G.player && G.player.finNow && (b.partDown ? b.partDown(name) : b.down) ? TN.sentence[gradeOfAny(['twinHale', 'twinHollow'])] : 1);
// How much longer he can't be knocked down after getting up, from Sure Footing.
const footingK = () => TN.footing * ((tal('tFoot1') ? 1 : 0) + (tal('tFoot2') ? 1 : 0));
// Which version of a skill he uses: 'A', 'B' or '' for the plain one.
const mutOf = id => (socketFor(id) ? G.save.muts[id] || '' : '');
// Whether version v of a skill is on: its own pick, or both at once (Twin Versions, data above)
const twinOf = id => tal('twinVer') && G.save.twinVer === id && TWINABLE.includes(id) && !!mutOf(id);
const verIs = (id, v) => mutOf(id) === v || twinOf(id);
const SOCKETS = {};
for (const id in TALENTS) if (TALENTS[id].kind === 'socket' && MUTS[TALENTS[id].skill]) SOCKETS[TALENTS[id].skill] = id;
const socketFor = skill => !!SOCKETS[skill] && tal(SOCKETS[skill]);

// Talents that aren't in the game yet: closed branches, and sockets for skills that don't exist.
const talentSealed = n => (n.line ? false : n.kind === 'shadow' ? !n.boss : !BRANCHES[n.branch].open || (n.kind === 'socket' && !MUTS[n.skill]));

// A socket for a skill he hasn't learned: its name and what it holds stay hidden (the user, 2026-12-05).
const socketHidden = (s, n) => n.kind === 'socket' && !!SKILLS[n.skill] && !ownsSkill(s, n.skill);
// Why a talent can't be learned now, or '' if it can.
function talentBlock(s, id) {
  const n = TALENTS[id];
  if (!throneOpen(s)) return 'Defeat Ashfang to wake the Throne';
  if (talentSealed(n)) return 'Not in the game yet';
  if (socketHidden(s, n)) return 'It opens once you know its skill';
  if (s.talents[id]) return 'Learned';
  if (n.branch && BRANCHES[n.branch].job && BRANCHES[n.branch].job !== jobOf(s)) return `Walk the ${BRANCHES[n.branch].name} path first`;
  if (n.kind === 'shadow') { if (!s.shadows.some(q => (n.shadows || [n.boss]).includes(q.type))) return `Raise ${n.need || SHADOW_DEFS[n.boss].name} as a shadow first`; }
  else if (n.line) { const q = LINES[n.line].nodes[n.ring - 1]; if (q && !s.talents[q.id]) return `Learn ${q.name} first`; }
  else {
    const need = RING_NEED[n.ring], got = inBranch(s.talents, n.branch);
    if (got < need) return `${need - got} more ${need - got === 1 ? 'point' : 'points'} in ${BRANCHES[n.branch].name} first`;
  }
  return talentsLeft(s) > 0 ? '' : 'No points left';
}
// Whether every talent in a set could have been learned, from the middle outwards.
function talentsHold(have) {
  for (const l in LINES) if (LINES[l].nodes.some((q, i, all) => have[q.id] && i && !have[all[i - 1].id])) return false;
  for (const b in BRANCHES) {
    let n = 0;
    for (const q of [...BRANCHES[b].nodes].sort((x, y) => x.ring - y.ring)) if (have[q.id]) { if (n < RING_NEED[q.ring]) return false; n++; }
  }
  return true;
}
function learnTalent(s, id) {
  if (talentBlock(s, id)) return false;
  s.talents[id] = true;
  const n = TALENTS[id];
  if (n.kind === 'socket' && !s.muts[n.skill]) s.muts[n.skill] = 'A';
  return true;
}
function canDropTalent(s, id) {
  if (!s.talents[id]) return false;
  const have = { ...s.talents };
  delete have[id];
  return talentsHold(have);
}
function dropTalent(s, id) {
  if (!canDropTalent(s, id)) return false;
  delete s.talents[id];
  return true;
}

// Puts a loaded save's talents in order: nothing unknown, sealed, out of reach or unpaid for.
function fixTalents(s) {
  const was = s.talents && typeof s.talents === 'object' ? s.talents : {}, muts = s.muts && typeof s.muts === 'object' ? s.muts : {};
  s.talents = {}; s.muts = {};
  // (v0.80.0: the Throne changed shape, so every talent is given back once)
  if ((s.throneV || 0) < 2) { for (const k in was) delete was[k]; s.throneV = 2; }
  for (const id in MUTS) if (MUTS[id].some(m => m.id === muts[id])) s.muts[id] = muts[id];
  const keep = { ...s.muts };
  for (const n of Object.values(TALENTS).sort((a, b) => a.ring - b.ring)) if (was[n.id] === true) learnTalent(s, n.id);
  // learning a socket picks its first version; a plain skill stays plain
  for (const id in s.muts) if (muts[id] === '' && !keep[id]) s.muts[id] = '';
}
