'use strict';
// Red Gates' own music. A Red boss used to play its phase 2 song from the first second. Now each has a Red
// arrangement of that song:
//   red-<boss>    its phase 2, half a step lower and a little faster, with a heartbeat on the giant drum, the low
//                 strings trembling on a minor second under everything, and the choir stabbing a cluster at the
//                 head of every second bar
//   red-<boss>-2  once the Red boss reaches its own second act: all that, plus the violins trembling high on the
//                 same minor second, crashes at every phrase, and the drum doubling
// Built from the boss's own phase 2 events, so its tune and instruments stay its own (core/music.js picks these).
// Promotion bosses have no Red, so no Red song. Loaded after every boss song.
(() => {
const { midi, DYN } = Mu;
const RED_BOSSES = ['ashfang', 'bell', 'matron', 'vael', 'thole', 'chiyo', 'serpent', 'twins', 'demon'];
const RED_MIX = { odaiko: 0.36, vctrem: 0.28, gmchoir: 0.3, crash: 0.22, gmtrem: 0.22 };

// A Red layer for `bars` bars of `bl` sixteenths, rooted on midi note r (the song's lowest common note, a step down)
function layer(bars, bl, r, hard) {
  const ev = [], half = Math.round(bl / 2), q = Math.max(1, Math.round(bl / 4));
  for (let b = 0; b < bars; b++) {
    const t = b * bl;
    // the heartbeat: two beats close together at the head of the bar (doubled when hard)
    for (const s of hard ? [0, 2, half, half + 2] : [0, 2]) ev.push({ t: t + s, inst: 'odaiko', k: s % half ? 2 : 0, m: null, len: 4, v: s % half ? 0.62 : 0.85, swell: 0, o: { barLen: bl } });
    // the trembling minor second, low
    if (b % 2 === 0) for (const m of [r, r + 1]) ev.push({ t, inst: 'vctrem', m, len: bl * 2, v: DYN.mp, swell: 1, o: { barLen: bl, attack: 0.3 } });
    // the choir's cluster, stabbed every second bar
    if (b % 2 === 0) for (const m of [r + 12, r + 13, r + 15, r + 19]) ev.push({ t, inst: 'gmchoir', m, len: q * 1.5, v: DYN.mf, swell: 0, o: { barLen: bl, attack: 0.02, release: 0.15, vib: 40, vibRate: 7 } });
    if (hard) {
      if (b % 2 === 0) for (const m of [r + 36, r + 37]) ev.push({ t, inst: 'gmtrem', m, len: bl * 2, v: DYN.p, swell: 1, o: { barLen: bl, attack: 0.4 } });
      if (b % 4 === 0) ev.push({ t, inst: 'crash', k: 0, m: null, len: 4, v: DYN.mf, swell: 0, o: { barLen: bl } });
    }
  }
  return ev;
}

// the song's root, from its bass: the most common pitch class among its lowest notes, put in octave 2
function rootOf(S) {
  const bl = S.barLen || 16, count = {};
  for (const sec of S.sections) for (const e of sec.build()) if (e.m != null && e.m < 48) count[e.m % 12] = (count[e.m % 12] || 0) + (e.len || 1);
  const pc = +Object.keys(count).sort((a, b) => count[b] - count[a])[0] || 9;
  return 36 + pc;
}

// (a note that would fall below the lowest recordings goes up an octave instead)
const down = e => (e.m == null ? e : { ...e, m: e.m - 1 < 30 ? e.m + 11 : e.m - 1 });
function redOf(type, hard) {
  const S = SONGS['boss-' + type + '-2'];
  if (!S) return null;
  const bl = S.barLen || 16, r = rootOf(S) - 1;
  return {
    ...S,
    title: S.title.replace(/ · (PHASE|FORM|ACT) 2.*$/, '') + ' · RED' + (hard ? ' · ACT 2' : ''),
    name: S.name + (hard ? ' (Red, unbound)' : ' (Red)'),
    info: 'Red arrangement of ' + S.name + ': half a step lower, faster, a heartbeat drum, a trembling minor second, choir clusters' + (hard ? ', high trembling violins and crashes' : ''),
    bpm: Math.round(S.bpm * 1.06),
    mix: { ...RED_MIX, ...S.mix },
    p2: hard ? undefined : 'red-' + type + '-2',
    rise: hard && S.rise ? { ...S.rise, build: () => S.rise.build().map(down) } : undefined,
    sections: S.sections.map(sec => ({ ...sec, build: () => [...sec.build().map(down), ...layer(sec.bars, bl, r, hard)] })),
  };
}
for (const t of RED_BOSSES) {
  const a = redOf(t, false), b = redOf(t, true);
  if (a) SONGS['red-' + t] = a;
  if (b) SONGS['red-' + t + '-2'] = b;
}
})();
