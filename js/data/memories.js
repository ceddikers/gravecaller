'use strict';
// Run rewards (docs/plan/09-home-runs-red-gates.md, part A). A memory is what a fallen hunter leaves him: it changes
// how something of his works until he comes home. A boon is what the Undertaker lays out at floor 2's fire.
// The numbers are here, and the words on screen are made from them. What they do: player/memories.js, world/run.js.

const MEM = {
  kindling: { life: 2, every: 0.4, k: 0.35, r: 46 },              // black flame behind a dash: k of his attack, every so often
  grip: { at: 3, mult: 0.9, reach: 620, speed: 1150, stagger: 4 },  // a knife with the third light attack of a chain
  first: { calm: 6 },                                               // seconds without landing a hit, and the next heavy attack opens
  flask: { reach: 460, mult: 0.6, stagger: 30, speed: 900 },        // the empty flask, thrown
  debt: { k: 2, most: 4 },                                          // the last hit he took, paid back (never more than `most` times his attack)
  twin: { k: 0.5, reach: 900 },                                     // a second signature, at this strength
  orders: { most: 6, least: 2 },                                    // Gravecall raises this many at most, and at least
  lantern: { reach: 700 },                                          // a perfect dodge sends a knife (Old Grip's) at whoever struck
  hours: { every: 3 },                                              // every third skill costs no mana
};

// who: the fallen hunter it comes from. line: what is left of them. on: what sets it off (two offered together never
// share one). needs: a skill he must have on a key for it to be offered.
const MEMS = {
  kindling: { name: 'KINDLING', icon: 'yKindling', on: 'dash', who: 'ISKA OF THE NIGHT WATCH', line: 'I never stood still long enough to burn.',
    say: () => `Your dash leaves black flame on the floor for ${MEM.kindling.life} seconds. Enemies standing in it burn for ${pctOf(MEM.kindling.k)} of your attack every ${MEM.kindling.every} seconds.` },
  grip: { name: 'OLD GRIP', icon: 'yGrip', on: 'light', who: 'OLD DORRAN', line: 'Three cuts, then the knife. It failed me only once.',
    say: () => `The third light attack of every chain throws a shadow knife at the nearest enemy: ${pctOf(MEM.grip.mult)} of your attack.` },
  first: { name: 'FIRST BLOOD', icon: 'yFirst', on: 'heavy', who: 'CAPTAIN BRISE', line: 'Strike first. I forgot it one time.',
    say: () => `After ${MEM.first.calm} seconds without landing a hit, your next heavy attack strikes as if from behind, and always crits.` },
  flask: { name: 'EMPTY FLASK', icon: 'yFlask', on: 'potion', who: 'TAM THE COOPER', line: 'Never waste the bottle.',
    say: () => `Drinking a potion throws the empty flask at the nearest enemy: ${pctOf(MEM.flask.mult)} of your attack and ${MEM.flask.stagger} Stagger.` },
  grief: { name: 'GRIEF', icon: 'crown', on: 'fall', who: 'WIDOW ANSEL', line: 'What I lost kept me standing.',
    say: () => 'When one of your shadows falls, one piece of your crown fills.' },
  debt: { name: 'BLOOD DEBT', icon: 'yDebt', on: 'hurt', who: 'ROOK, WHO KEPT THE LEDGER', line: 'Everything taken from me, I wrote down.',
    say: () => `The next heavy attack you land also deals ${MEM.debt.k} times the damage of the last hit you took.` },
  twin: { name: 'TWIN SIGNATURE', icon: 'yTwin', on: 'signature', who: 'THE HARROW TWINS', line: 'We always moved as one.',
    say: () => `When a shadow uses its signature, the nearest other shadow uses its own on the same enemy, at ${pctOf(MEM.twin.k)} damage, for no Authority.` },
  orders: { name: 'STANDING ORDERS', icon: 'grave', on: 'grave', needs: 'grave', who: 'MARSHAL ODE', line: 'Fewer, and they stay. That was the whole of it.',
    say: () => `Gravecall raises ${MEM.orders.most} at most, and they stay until they fall or you leave the floor. Never more than ${MEM.orders.most} at once.` },
  // the lost parties' own (world/lost.js): offered only once two of the party are found
  lantern: { name: 'KEPT LIGHT', icon: 'mLamp', on: 'perfect', party: 'kennel', who: 'THE KESTREL PARTY', line: 'Whatever is in the cages hates the light.',
    say: () => `A perfect dodge throws a shadow knife at whoever struck at you: ${pctOf(MEM.grip.mult)} of your attack.` },
  hours: { name: 'THE HOURS', icon: 'uToll', on: 'skill', party: 'chapel', who: 'THE BELLRINGERS', line: 'We kept the hours, even down there.',
    say: () => `Every ${['', '', 'second', 'third', 'fourth'][MEM.hours.every]} skill you use costs no mana.` },
};

// (v0.48.0) Many more, so that no two runs feel alike (the user: "way more memories per run to add variety"). Each is
// set off by one thing (on), and two set off by the same thing are never offered together. What they do: player/memories.js.
Object.assign(MEM, {
  rend: { k: 0.6, stagger: 3 },                                    // a dash through an enemy cuts it
  wind: { mp: 4 },                                                  // mana for each dash
  whet: { per: 0.05, most: 8 },                                     // each light attack that lands: the next heavy attack, 5% more, 8 times at most
  razor: { at: 2, len: 320, w: 64, speed: 950, mult: 0.6, stagger: 3 },   // a cut thrown along the floor with the second light attack
  quake: { k: 0.5, r: 150, stagger: 4 },                            // a heavy attack shakes the floor round what it hit
  exec: { below: 0.3, k: 1.5 },                                     // heavy attacks on the nearly dead
  stun: { k: 1.3 },                                                 // more Stagger from heavy attacks
  keen: { k: 0.3 },                                                 // a crit bleeds for this much of the hit over 4 s
  lucky: { crit: 0.12 },
  spark: { mp: 3 },                                                 // mana for each crit
  harvest: { heal: 0.02 },                                          // health for each enemy that dies
  pyre: { k: 0.5, r: 120, stagger: 4 },                             // enemies that die burst
  spoils: { mp: 5 },                                                // mana for each enemy that dies
  frenzy: { per: 0.08, most: 3, time: 4 },                          // attack speed for each enemy that dies
  spite: { k: 0.8, r: 160, cd: 4, stagger: 6 },                     // a hit taken throws enemies back
  iron: { cd: 20 },                                                 // a hit that does nothing, this often
  focus: { mp: 15 },                                                // mana for a perfect dodge
  surge: { k: 1.15 },                                               // skill damage
  conduit: { heal: 0.03 },                                          // health for each skill
  stand: { below: 0.3, k: 1.3 },                                    // damage while badly hurt
  pride: { k: 1.15 },                                               // damage at full health
  giant: { k: 1.15 },                                               // damage to bosses and marked enemies
  breaker: { k: 1.4 },                                              // how much faster boss parts wear down
  rally: { heal: 0.06 },                                            // health when a shadow falls
  dose: { heal: 0.6 },                                              // a potion heals this much instead of 40%
  rush: { k: 1.25, time: 6 },                                       // attack speed after a potion
});
Object.assign(MEMS, {
  rend: { name: 'TRAIL OF CUTS', icon: 'yRend', on: 'dash', who: 'VESNA THE QUICK', line: '',
    say: () => `Dashing through an enemy cuts it for ${pctOf(MEM.rend.k)} of your attack.` },
  wind: { name: 'SECOND WIND', icon: 'yWind', on: 'dash', who: 'OLD PELL', line: '',
    say: () => `Every dash gives you ${MEM.wind.mp} mana.` },
  whet: { name: 'WHETSTONE', icon: 'yWhet', on: 'light', who: 'GARRO THE SMITH', line: '',
    say: () => `Every light attack that lands makes your next heavy attack deal ${pctOf(MEM.whet.per)} more, up to ${pctOf(MEM.whet.per * MEM.whet.most)}.` },
  razor: { name: 'RAZOR WIND', icon: 'yRazor', on: 'light', who: 'SELKA OF THE EAST WATCH', line: '',
    say: () => `The second light attack of every chain throws a cut along the floor: ${pctOf(MEM.razor.mult)} of your attack to everything in its path.` },
  quake: { name: 'AFTERSHOCK', icon: 'yQuake', on: 'heavy', who: 'BRANN STONEBACK', line: '',
    say: () => `Heavy attacks shake the floor round the enemy they hit: ${pctOf(MEM.quake.k)} of your attack to every other enemy close by.` },
  exec: { name: 'EXECUTIONER', icon: 'yExec', on: 'heavy', who: 'THE HEADSMAN OF VARR', line: '',
    say: () => `Heavy attacks deal ${pctOf(MEM.exec.k - 1)} more to enemies below ${pctOf(MEM.exec.below)} health.` },
  stun: { name: 'CONCUSSION', icon: 'yStun', on: 'heavy', who: 'MAUL-HAND TESS', line: '',
    say: () => `Heavy attacks deal ${pctOf(MEM.stun.k - 1)} more Stagger.` },
  keen: { name: 'OPEN WOUND', icon: 'yKeen', on: 'crit', who: 'DOCTOR AMMEL', line: '',
    say: () => `Critical hits make the enemy bleed for ${pctOf(MEM.keen.k)} of the hit over ${GEAR.tooth.time} seconds.` },
  lucky: { name: 'GAMBLER\'S EYE', icon: 'yLucky', on: 'crit', who: 'DICE NORRY', line: '',
    say: () => `+${pctOf(MEM.lucky.crit)} critical chance.` },
  spark: { name: 'SPARK', icon: 'ySpark', on: 'crit', who: 'LISSE OF THE LAMPS', line: '',
    say: () => `Every critical hit gives you ${MEM.spark.mp} mana.` },
  harvest: { name: 'HARVEST', icon: 'yHarvest', on: 'kill', who: 'FARMER HOLT', line: '',
    say: () => `Whenever an enemy dies, you heal ${pctOf(MEM.harvest.heal)} of your health.` },
  pyre: { name: 'PYRE', icon: 'yPyre', on: 'kill', who: 'ASHEN MARA', line: '',
    say: () => `Enemies burst when they die: ${pctOf(MEM.pyre.k)} of your attack to every enemy close to them.` },
  spoils: { name: 'SPOILS', icon: 'ySpoils', on: 'kill', who: 'CUTPURSE DEL', line: '',
    say: () => `Whenever an enemy dies, you get ${MEM.spoils.mp} mana.` },
  frenzy: { name: 'BLOODRUSH', icon: 'yFrenzy', on: 'kill', who: 'WILD ODA', line: '',
    say: () => `Whenever an enemy dies, you attack ${pctOf(MEM.frenzy.per)} faster for ${MEM.frenzy.time} seconds. Up to ${MEM.frenzy.most} times at once.` },
  spite: { name: 'SPITE', icon: 'ySpite', on: 'hurt', who: 'GRUDGE-KEEPER YLL', line: '',
    say: () => `When you are hit, enemies close to you are thrown back and take ${pctOf(MEM.spite.k)} of your attack. At most once every ${MEM.spite.cd} seconds.` },
  iron: { name: 'IRON SKIN', icon: 'yIron', on: 'hurt', who: 'SER ADRIC', line: '',
    say: () => `Once every ${MEM.iron.cd} seconds, a hit deals you no damage.` },
  poise: { name: 'POISE', icon: 'yPoise', on: 'perfect', who: 'DANCER IOLE', line: '',
    say: () => 'After a perfect dodge, your next hit is always a critical hit.' },
  focus: { name: 'STILL MIND', icon: 'yFocus', on: 'perfect', who: 'BROTHER QUEN', line: '',
    say: () => `A perfect dodge gives you ${MEM.focus.mp} mana.` },
  surge: { name: 'SURGE', icon: 'ySurge', on: 'skill', who: 'MAGE ORRIN', line: '',
    say: () => `Your skills deal ${pctOf(MEM.surge.k - 1)} more damage.` },
  conduit: { name: 'CONDUIT', icon: 'yConduit', on: 'skill', who: 'HEALER BETH', line: '',
    say: () => `Every skill you use heals you for ${pctOf(MEM.conduit.heal)} of your health.` },
  stand: { name: 'LAST STAND', icon: 'yStand', on: 'low', who: 'CAPTAIN VOSS', line: '',
    say: () => `While below ${pctOf(MEM.stand.below)} health, you deal ${pctOf(MEM.stand.k - 1)} more damage.` },
  pride: { name: 'UNMARKED', icon: 'yPride', on: 'full', who: 'PROUD SAREN', line: '',
    say: () => `While at full health, you deal ${pctOf(MEM.pride.k - 1)} more damage.` },
  giant: { name: 'GIANTSLAYER', icon: 'yGiant', on: 'boss', who: 'LITTLE TOMAS', line: '',
    say: () => `You deal ${pctOf(MEM.giant.k - 1)} more damage to bosses and marked enemies.` },
  breaker: { name: 'BONEBREAKER', icon: 'yBreaker', on: 'boss', who: 'HUNTER KAEL', line: '',
    say: () => `Your hits wear boss parts down ${pctOf(MEM.breaker.k - 1)} faster.` },
  rally: { name: 'RALLY', icon: 'yRally', on: 'fall', who: 'STANDARD-BEARER IVO', line: '',
    say: () => `When one of your shadows falls, you heal ${pctOf(MEM.rally.heal)} of your health.` },
  dose: { name: 'DOUBLE DOSE', icon: 'yDose', on: 'potion', who: 'APOTHECARY WEN', line: '',
    say: () => `Potions heal ${pctOf(MEM.dose.heal)} of your health instead of 40%.` },
  rush: { name: 'ADRENALINE', icon: 'yRush', on: 'potion', who: 'RUNNER KIT', line: '',
    say: () => `Drinking a potion makes you attack ${pctOf(MEM.rush.k - 1)} faster for ${MEM.rush.time} seconds.` },
});
// (v0.51.0) Twenty-five more, from a look at other games' run rewards (the user, 2026-12-05: "i want more memories
// added ... research other similar games"): ones that work with the new dash charges, ones that build a light-attack
// run out of timing rather than holding the button, statuses with their payoffs, three with a real cost, and three
// pairs (pair: offered only while he holds both). What they do: player/memories.js.
Object.assign(MEM, {
  lungs: { n: 1 },                                                  // one more dash charge
  quick: { k: 0.6, mp: 5 },                                         // charges come back this much sooner; mana each dash
  after: { k: 0.8, r: 140, slow: 0.7, time: 1.5, stagger: 4 },      // a burst where his last charge left
  momentum: { per: 0.25, most: 3, time: 2 },                        // each charge spent lately: the next light attack
  escape: {},                                                       // a perfect dodge refills every charge
  falter: { k: 0.7, time: 5 },                                      // whoever he dodged deals less
  beat: { k: 1.4, late: 0.3 },                                      // a light pressed after the last one landed
  flurry: { per: 0.05, most: 5, time: 6 },                          // each full chain: attack speed and light damage
  cuts: { need: 8, pair: 5, k: 1.2, stagger: 6, time: 4 },          // cuts on an enemy until they burst
  siphon: { mp: 1, fin: 4 },                                        // mana from lights, and from a finisher
  slip: {},                                                         // a dash out of a light keeps the chain
  crack: { k: 1.4, part: 1.4, time: 5 },                            // after a heavy attack: lights on it
  reply: { k: 1.5, time: 1.5 },                                     // a heavy attack soon after a perfect dodge
  doom: { k: 0.35, time: 2 },                                       // a crit's mark bursts for this much of what it took
  breath: { reach: 400 },                                           // an enemy dying this close gives a charge back
  spellstep: {},                                                    // a skill gives a charge back
  well: { k: 1, r: 170, stagger: 10 },                              // a potion: every charge, and a ring
  braced: { k: 0.75 },                                              // hits at full health
  edge: { below: 0.3, k: 2 },                                       // the perfect dodge's moment, while badly hurt
  grudge: { k: 1.25, hurt: 1.2 },                                   // more to bosses, and more from them
  shard: { mp: 25 },                                                // a part broken: every charge, and mana
  glass: { hp: 0.7, k: 1.25 },                                      // less health, more damage
  storm: {}, reaper: { k: 2 }, cascade: {},
});
Object.assign(MEMS, {
  lungs: { name: 'DEEP LUNGS', icon: 'yLungs', on: 'dash', who: 'DIVER OSK', line: '',
    say: () => `Your dash holds ${MEM.lungs.n} more charge.` },
  quick: { name: "COURIER'S LEGS", icon: 'yQuick', on: 'dash', who: 'COURIER BEL', line: '',
    say: () => `Dash charges come back ${pctOf(1 - MEM.quick.k)} sooner, but every dash costs ${MEM.quick.mp} mana.` },
  after: { name: 'TRAILING SHADE', icon: 'yAfter', on: 'dash', who: 'MIRROR-EYED SUNE', line: '',
    say: () => `Dashing with your last charge leaves a burst where you stood: ${pctOf(MEM.after.k)} of your attack to enemies close by, and they are ${pctOf(1 - MEM.after.slow)} slower for ${MEM.after.time} seconds.` },
  momentum: { name: 'MOMENTUM', icon: 'yMomentum', on: 'dash', who: 'RUNNER HAVA', line: '',
    say: () => `Each dash charge you spent in the last ${MEM.momentum.time} seconds makes your next light attack deal ${pctOf(MEM.momentum.per)} more, up to ${pctOf(MEM.momentum.per * MEM.momentum.most)}.` },
  escape: { name: 'CLEAN ESCAPE', icon: 'yEscape', on: 'perfect', who: 'THIEF MOLL', line: '',
    say: () => 'A perfect dodge refills all your dash charges.' },
  falter: { name: 'FALTER', icon: 'yFalter', on: 'perfect', who: 'DUELIST RENN', line: '',
    say: () => `A perfect dodge weakens whoever struck at you: they deal ${pctOf(1 - MEM.falter.k)} less damage for ${MEM.falter.time} seconds. Bosses too.` },
  beat: { name: 'ON THE BEAT', icon: 'yBeat', on: 'light', who: 'DRUMMER JOSS', line: '',
    say: () => `A light attack you press after the last one lands (not held down) deals ${pctOf(MEM.beat.k - 1)} more. A small ring shows when you hit the beat.` },
  flurry: { name: 'FLURRY', icon: 'yFlurry', on: 'light', who: 'BLADE-DANCER KIRO', line: '',
    say: () => `When every light attack of a chain lands, you attack ${pctOf(MEM.flurry.per)} faster and your light attacks deal ${pctOf(MEM.flurry.per)} more for ${MEM.flurry.time} seconds. Up to ${MEM.flurry.most} times at once.` },
  cuts: { name: "TAILOR'S CUTS", icon: 'yCuts', on: 'light', who: 'TAILOR WEN', line: '',
    say: () => `Every light attack that lands leaves a cut on the enemy. At ${MEM.cuts.need} cuts they all open at once: ${pctOf(MEM.cuts.k)} of your attack. Cuts fade after ${MEM.cuts.time} seconds without a new one.` },
  siphon: { name: 'SIPHON', icon: 'ySiphon', on: 'light', who: 'LEECH-HAND ORO', line: '',
    say: () => `Every light attack that lands gives you ${MEM.siphon.mp} mana, and every heavy attack that lands gives you ${MEM.siphon.fin}.` },
  slip: { name: 'SIDESTEP', icon: 'ySlip', on: 'light', who: 'FENCER ALIS', line: '',
    say: () => 'Dashing out of a light attack keeps your chain going, and your next light attack is a critical hit.' },
  crack: { name: 'CRACKED', icon: 'yCrack', on: 'heavy', who: 'MASON TORV', line: '',
    say: () => `A heavy attack cracks what it hits for ${MEM.crack.time} seconds: your light attacks on it deal ${pctOf(MEM.crack.k - 1)} more and wear boss parts ${pctOf(MEM.crack.part - 1)} faster.` },
  reply: { name: 'QUICK REPLY', icon: 'yReply', on: 'heavy', who: 'SER HALVARD', line: '',
    say: () => `A heavy attack within ${MEM.reply.time} seconds of a perfect dodge deals ${pctOf(MEM.reply.k - 1)} more damage and Stagger.` },
  doom: { name: 'DOOM MARK', icon: 'yDoom', on: 'crit', who: 'THE PALE AUGUR', line: '',
    say: () => `A critical hit marks the enemy. ${MEM.doom.time} seconds later the mark bursts for ${pctOf(MEM.doom.k)} of all the damage you dealt it meanwhile.` },
  breath: { name: 'CATCH BREATH', icon: 'yBreath', on: 'kill', who: 'SCOUT FENN', line: '',
    say: () => 'Whenever an enemy dies close to you, one dash charge comes back.' },
  spellstep: { name: 'SPELLSTEP', icon: 'ySpellstep', on: 'skill', who: 'WARLOCK IMRE', line: '',
    say: () => 'Every skill you use brings back one dash charge.' },
  well: { name: 'WELLSPRING', icon: 'yWell', on: 'potion', who: 'WELL-KEEPER ODA', line: '',
    say: () => `Drinking a potion refills all your dash charges and sends out a ring: ${pctOf(MEM.well.k)} of your attack to everything close.` },
  braced: { name: 'BRACED', icon: 'yBraced', on: 'full', who: 'SHIELD-SISTER AUD', line: '',
    say: () => `While at full health, hits deal you ${pctOf(1 - MEM.braced.k)} less.` },
  edge: { name: 'KNIFE\'S EDGE', icon: 'yEdge', on: 'low', who: 'ACROBAT NIM', line: '',
    say: () => `While below ${pctOf(MEM.edge.below)} health, the moment for a perfect dodge is ${MEM.edge.k === 2 ? 'twice' : MEM.edge.k + ' times'} as long.` },
  grudge: { name: 'GRUDGE', icon: 'yGrudge', on: 'boss', who: 'OATH-BREAKER MAEL', line: '',
    say: () => `You deal ${pctOf(MEM.grudge.k - 1)} more damage to bosses, but in a boss fight you take ${pctOf(MEM.grudge.hurt - 1)} more.` },
  shard: { name: 'SPLINTER', icon: 'yShard', on: 'boss', who: 'PROSPECTOR GIL', line: '',
    say: () => `Breaking a boss part refills all your dash charges and gives you ${MEM.shard.mp} mana.` },
  glass: { name: 'GLASS BLADE', icon: 'yGlass', on: 'hurt', who: 'BLADESMITH YVA', line: '',
    say: () => `You have ${pctOf(1 - MEM.glass.hp)} less health, and deal ${pctOf(MEM.glass.k - 1)} more damage.` },
  // pairs: each needs both of the two named, and is offered ahead of anything else while he holds them
  storm: { name: 'STORMSTEP', icon: 'yStorm', on: 'pair', pair: ['beat', 'momentum'], who: 'DRUMMER JOSS AND RUNNER HAVA', line: '',
    say: () => 'An on-the-beat light attack that ends a chain brings back one dash charge. (ON THE BEAT and MOMENTUM)' },
  reaper: { name: 'REAPER\'S DUE', icon: 'yReaper', on: 'pair', pair: ['doom', 'crack'], who: 'THE PALE AUGUR AND MASON TORV', line: '',
    say: () => `A heavy attack bursts a doom mark at once, for ${MEM.reaper.k} times as much. (DOOM MARK and CRACKED)` },
  cascade: { name: 'CASCADE', icon: 'yCascade', on: 'pair', pair: ['cuts', 'flurry'], who: 'TAILOR WEN AND BLADE-DANCER KIRO', line: '',
    say: () => `Thousand Cuts opens at ${MEM.cuts.pair} cuts instead of ${MEM.cuts.need}. (THOUSAND CUTS and FLURRY)` },
});

// Memories that need his shadows (he must have the crown for them to be offered)
const MEM_CROWN = ['grief', 'twin', 'rally'];

// What breaking an anchor gives (v0.48.0): a choice of this many memories, on floor 1, 2 and 3
const ANCHOR_PICK = [2, 2, 3];

// The Undertaker's boons. price: what the second one costs. priced: never the free one.
const DEAL = { price: 80, tithe: 6, banner: 60, coals: 2, legs: 1 };
const DEALS = {
  flask: { name: 'SPARE FLASK', icon: 'potion', say: () => 'One more potion now, and you can carry one more.' },
  oil: { name: 'LANTERN OIL', icon: 'mLamp', say: () => "Each floor's fallen hunter, find and grave light are on your map as you arrive." },
  coals: { name: 'BANKED COALS', icon: 'gRest', say: () => `Each quiet fire can be rested at ${DEAL.coals} times.` },
  restless: { name: 'RESTLESS DEAD', icon: 'uRestless', say: () => 'Flames wait for you until you leave the floor.' },
  tithe: { name: 'GRAVE TITHE', icon: 'mSalt', say: () => `Every pack you clear leaves ${DEAL.tithe} Grave Salt.` },
  banner: { name: 'BLACK BANNER', icon: 'uBanner', say: () => `When your last shadow falls, all of them re-form at once. At most once every ${DEAL.banner} seconds.` },
  legs: { name: 'STEADY LEGS', icon: 'uLegs', say: () => `After you get up from a knockdown, STEADY lasts twice as long, and your GET UP cooldown is half as long.` },
  pall: { name: 'PALL', icon: 'uPall', say: () => 'Once a floor, you rise where you fell instead of at the fire.' },
  candle: { name: 'SECOND CANDLE', icon: 'iCandle', say: () => 'At the next fallen hunter you take both memories.' },
  toll: { name: 'PAID TOLL', icon: 'uToll', say: () => 'Anchors you do not need pay as much as the ones you do.' },
  coffin: { name: 'HEAVY COFFIN', icon: 'uCoffin', priced: true, say: () => 'One more Command until you come home. It is never the free one.' },
};

// A hazard room's memories: how many to choose from, by how hard the room was (floor 1, 2, 3; a Red Gate's floor counts
// one harder), and what the window calls it
const HAZ_PICK = [2, 3, 4];
const HAZ_WORD = ['FLOOR 1', 'FLOOR 2', 'FLOOR 3'];

// What a grave light is worth, with all three of a run lit.
const LIGHTS = { arise: 10, reach: 1100 };

const hasMem = id => !!(G.run && G.run.mems && G.run.mems.includes(id));
const hasDeal = id => !!(G.run && G.run.deals && G.run.deals.includes(id));
const potionCap = () => REWARD.potions + (hasDeal('flask') ? 1 : 0) + (tal('tPockets') ? 1 : 0) + (tal('alch') ? 1 : 0);
// (how many he starts a fight with: Deep Pockets adds one)
const potionStart = () => 3 + (tal('tPockets') ? 1 : 0) + (tal('alch') ? 1 : 0);
const lightsAll = () => !!(G.run && G.run.lights && G.run.lights.length === 3 && G.run.lights.every(Boolean));
