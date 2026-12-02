'use strict';
// Hordes. The smallest enemies come in crowds, and each of them alone is weak: a light cut or two kills
// it, and its own blows are light. Only while they are his enemies, though. The same creature raised as
// a shadow, or met in one of the bestiary's trials, is as strong as its entry says (mobDef).
//
// The bigger ones come as they always have, and lead the crowd. However many come, a room is worth the
// same XP (see foeXp in world/goals.js, which counts what was really sent).

// hp, dmg: a horde foe's, against its entry. n: how many come for each one in a room's list, or as many
// as it takes to make `least`, up to `most` for each. first: the same, for the first room he ever
// enters. out: how many are in the room when a wave starts. more: another pack comes when this many are
// left. pack: how many come together. bring: how many a goal sends at a time. rush: how many are in the
// wave of nothing but small ones, between a room's other two.
const HORDE = {
  kinds: ['fangling', 'spiderling', 'imp', 'thrall', 'oathblade', 'watchman'],
  hp: 0.4, dmg: 0.7, n: 4, least: 12, most: 6, first: 2, out: 14, more: 9, pack: 5, bring: 3, rush: 15,
};
const isHorde = type => HORDE.kinds.includes(type);

// Makes one of the small ones weak, as it comes into a room.
function thinOut(e) {
  if (G.trial || e.team !== 'foe' || !isHorde(e.type)) return;
  e.horde = true;
  e.maxHp *= HORDE.hp; e.hp = e.maxHp; e.dmg *= HORDE.dmg;
}

// A room's list of waves, with its crowds filled out.
function swell(waves, first) {
  const out = waves.map(wave => {
    const small = wave.reduce((sum, [type, n]) => sum + (isHorde(type) ? n : 0), 0), k = first ? HORDE.first : clamp(HORDE.least / small, HORDE.n, HORDE.most);
    return wave.map(([type, n]) => [type, isHorde(type) ? Math.round(n * k) : n]);
  });
  const kinds = [...new Set(waves.flat().map(w => w[0]).filter(isHorde))];
  if (!first && kinds.length) out.splice(1, 0, kinds.map((type, i) => [type, Math.floor((HORDE.rush + i) / kinds.length)]));
  return out;
}

// Whether a foe can start an attack. Two can attack at once, and up to six in a crowd, but never more
// than two of the bigger ones, or two of those that throw things.
function mayAttack(e) {
  let crowd = 0, big = 0, far = 0;
  for (const o of G.enemies) {
    if (o.dead) continue;
    if (o.horde) crowd++; else if (o.hasToken) big++;
    if (o.hasToken && o.type === 'imp') far++;
  }
  return G.tokens < clamp(Math.floor(crowd / 2.5), 2, 6) && (!!e.horde || big < 2) && (e.type !== 'imp' || far < 2);
}

// Clear floor in a zone, away from him. near: a point it has to be close to
function hordeSpot([x0, y0, x1, y1], near, away = 380) {
  const p = G.player, q = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  for (let tries = 0; tries < 60 || (tries < 400 && Blocks.at(q.x, q.y, 50)); tries++) {
    if (near && tries < 60) {
      const a = rand(TAU), d = rand(50, 110 + tries * 2);
      q.x = clamp(near.x + Math.cos(a) * d, x0, x1); q.y = clamp(near.y + Math.sin(a) * d, y0, y1);
    } else { q.x = rand(x0, x1); q.y = rand(y0, y1); }
    if (Math.hypot(q.x - p.x, q.y - p.y) > (near ? away - 80 : away) && !Blocks.at(q.x, q.y, 50)) break;
  }
  return q;
}

// The next wave: the bigger ones first, each with part of the crowd round it. Those there is no room for
// yet wait in r.more, and come a pack at a time as the rest are killed (hordeStep).
function nextWave() {
  const r = G.room;
  r.wave++;
  r.zone = (r.def.zones && r.def.zones[Math.min(r.wave, r.def.zones.length - 1)]) || (b => [b.x + 80, b.y + 80, b.x + b.W - 80, b.y + b.H - 80])(roomBox());
  const all = r.def.waves[r.wave].flatMap(([type, n]) => Array(n).fill(type)), big = all.filter(t => !isHorde(t)), small = shuffled(all.filter(isHorde));
  const now = Math.max(0, HORDE.out - big.length), packs = Math.max(big.length, Math.ceil(Math.min(small.length, now) / HORDE.pack)), at = [];
  for (let i = 0; i < packs; i++) {
    at.push(hordeSpot(r.zone));
    if (big[i]) spawnWolf(big[i], at[i].x, at[i].y, 'foe');
  }
  small.slice(0, now).forEach((type, i) => { const q = hordeSpot(r.zone, at[i % packs]); spawnWolf(type, q.x, q.y, 'foe'); });
  r.more = small.slice(now);
}

function hordeStep() {
  const r = G.room;
  if (!r.more || !r.more.length || G.enemies.length > HORDE.more) return;
  const at = hordeSpot(r.zone);
  for (const type of r.more.splice(0, HORDE.pack)) { const q = hordeSpot(r.zone, at); spawnWolf(type, q.x, q.y, 'foe'); }
}
