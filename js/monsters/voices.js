'use strict';
// Each gate monster's own voice (core/sfx-monsters.js): what it cries before it attacks (tell), as it attacks,
// when hurt (yelp) and as it dies. Extra cries a kit has (slam, dive, bellows) are kept. Loaded after every monster.
(() => {
const V = {
  thrall: 'thrall', acolyte: 'acolyte', stormling: 'storm', eel: 'eel', imp: 'imp', golem: 'golem', warden: 'warden',
  oathblade: 'oath', oathlance: 'oath', spiderling: 'spider', leaper: 'leaper', toller: 'toller',
  watchman: 'watch', bearer: 'bearer', clutch: 'clutch', weaver: 'weaver', hookman: 'hook', prentice: 'prentice',
};
for (const k in V) {
  const kit = KITS[k];
  if (!kit) continue;
  const n = V[k];
  kit.voice = { ...(kit.voice || {}), tell: n + 'Tell', attack: n + 'Attack', yelp: n + 'Yelp', die: n + 'Die' };
}
})();
