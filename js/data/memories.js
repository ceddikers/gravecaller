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
