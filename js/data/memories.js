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
// Memories that need his shadows (he must have the crown for them to be offered)
const MEM_CROWN = ['grief', 'twin', 'rally'];

// What breaking an anchor gives (v0.48.0): a choice of this many memories, on floor 1, 2 and 3
const ANCHOR_PICK = [2, 2, 3];

// The Undertaker's boons. price: what the second one costs. priced: never the free one.
const DEAL = { price: 80, tithe: 6, banner: 60, coals: 2 };
const DEALS = {
  flask: { name: 'SPARE FLASK', icon: 'potion', say: () => 'One more potion now, and you can carry one more.' },
  oil: { name: 'LANTERN OIL', icon: 'mLamp', say: () => "Each floor's fallen hunter, find and grave light are on your map as you arrive." },
  coals: { name: 'BANKED COALS', icon: 'gRest', say: () => `Each quiet fire can be rested at ${DEAL.coals} times.` },
  restless: { name: 'RESTLESS DEAD', icon: 'uRestless', say: () => 'Flames wait for you until you leave the floor.' },
  tithe: { name: 'GRAVE TITHE', icon: 'mSalt', say: () => `Every pack you clear leaves ${DEAL.tithe} Grave Salt.` },
  banner: { name: 'BLACK BANNER', icon: 'uBanner', say: () => `When your last shadow falls, all of them re-form at once. At most once every ${DEAL.banner} seconds.` },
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
const potionCap = () => REWARD.potions + (hasDeal('flask') ? 1 : 0);
const lightsAll = () => !!(G.run && G.run.lights && G.run.lights.length === 3 && G.run.lights.every(Boolean));
