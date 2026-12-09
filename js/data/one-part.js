'use strict';
// One part per boss (plan 21 build 8c). Before, each breakable part left its own material: 33 of them. Now every part
// of a boss leaves the same one (its first), one for each part broken, and a recipe that asked for two of its parts asks
// for two of that one. Which part you break still matters in the fight. A material with its own way to earn it (M.how,
// the Ronin General's sword binding) stays its own. An old save's parts become the boss's part, one for one (fixGear).
// Loaded after every file that adds materials or items.
(function onePart() {
  const first = {};
  for (const id of Object.keys(MATS)) {
    const M = MATS[id];
    if (!M.part || M.how) continue;
    const boss = M.part[0];
    if (!first[boss]) { first[boss] = id; continue; }
    const keep = MATS[first[boss]];
    for (const name of M.part.slice(1)) if (!keep.part.includes(name)) keep.part.push(name);
    MAT_ALIAS[id] = first[boss];
    delete MATS[id];
  }
  for (const it of Object.values(ITEMS)) {
    const cost = {};
    for (const [m, n] of Object.entries(it.cost || {})) cost[matId(m)] = (cost[matId(m)] || 0) + n;
    it.cost = cost;
  }
})();
