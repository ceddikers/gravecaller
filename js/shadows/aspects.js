'use strict';
// Aspects (docs/plan/17 section 6; the user's idea): every shadow in the squad gives the hunter a bonus, so the squad
// helps finish a build. A boss shadow gives a large one that grows with its grade; a small type gives a small fixed
// one (once for the type, however many bodies it stands as). Whoever leads counts double. It counts from the moment the
// shadow is in the squad and stays when it falls (the user, 2026-12-07), so losing one doesn't weaken him twice.
// Not in exams, like bonds.
//   kinds: str agi vit int (stat points), mana (max mana), counter (counter damage), critD (crit damage),
//          leech (health won back by a heavy attack that lands), stagger (Stagger dealt), cd (skill cooldowns shorter),
//          heavy (heavy attack damage)

// Plan 21 build 8b: the thirty Aspects (a different stat or bonus for each kind of shadow) are one TIER BONUS now: every
// shadow in the squad gives +N to every stat by its tier, and the lead's bond is the one named effect. Whoever leads
// still gives double, Kinship and Second Bonus (Sovereign) and Lone Monarch (Vessel) still work on it.
const TIER_BONUS = [1, 1, 2, 2, 3];   // to every stat, Common to Marshal
const ASPECTS = {};   // (no longer read: kept so older files that add to it still load)
const ASPECT_CD_MOST = 0.3;   // skill cooldowns never more than this much shorter
const ASPECT_STATS = { str: 'Strength', agi: 'Agility', vit: 'Vitality', int: 'Intellect' };

// One shadow's tier bonus (before the lead's double)
function aspectOne(sh) { return TIER_BONUS[clamp(sh.grade | 0, 0, TIER_BONUS.length - 1)]; }
// What his shadows give him now: { all, str, agi, vit, int }, empty in an exam
function aspectsNow(save = G.save) {
  const o = {};
  if (!save || !save.shadows || G.exam) return o;
  const lead = leadOf(save.shadows);
  let all = 0;
  for (const sh of save.shadows) {
    if (!sh.deployed || !SHADOW_DEFS[sh.type]) continue;
    all += aspectOne(sh) * (sh === lead ? 2 * (save.talents && save.talents.kin === true ? SV.kin : 1) : 1);
  }
  // Second Bonus (Sovereign): the highest-tier boss shadow he owns that isn't out, at half
  const spare = save.talents && save.talents.second === true ? secondAspect(save) : null;
  if (spare) all += aspectOne(spare) * 0.5;
  // Lone Monarch (Vessel): with no shadows deployed, one boss shadow's bonus of his choice, at its tier
  const solo = loneAspect(save);
  if (solo) all += aspectOne(solo);
  all = Math.floor(all);
  if (all) { o.all = all; for (const k in ASPECT_STATS) o[k] = all; }
  return o;
}
const aspectOf = k => aspectsNow()[k] || 0;
const secondAspect = save => save.shadows.filter(sh => !sh.deployed && isChampion(sh.type)).sort((a, b) => (b.grade | 0) - (a.grade | 0))[0] || null;
// the boss shadows he could pick for Lone Monarch: his best tier of each type
const loneChoices = save => {
  const best = {};
  for (const sh of save.shadows || []) if (isChampion(sh.type) && (!best[sh.type] || (sh.grade | 0) > (best[sh.type].grade | 0))) best[sh.type] = sh;
  return Object.values(best);
};
const loneAspect = save => save.talents && save.talents.lone === true && save.loneAsp && !save.shadows.some(q => q.deployed) ? loneChoices(save).find(q => q.type === save.loneAsp) || null : null;
// in words
const aspectSay = (k, v) => `+${v} to every stat`;
// For the squad screen: what this shadow gives, and how it grows
function aspectRow(sh, lead) {
  if (!SHADOW_DEFS[sh.type]) return null;
  const v = aspectOne(sh), leads = sh === lead;
  return {
    text: `+${v} to every stat${leads ? `, doubled while it leads (+${v * 2})` : ''}`,
    tip: () => [['Tier bonus', 'title'], ['Every shadow in your squad gives you this, from the moment it is deployed, and you keep it if it falls. Whoever leads gives double. Not in exams.'],
      ...GRADES.map((g, i) => [`${g}: +${TIER_BONUS[i]} to every stat`, i === (sh.grade | 0) ? 'num' : 'text'])],
  };
}

{
  const P = Player.prototype, re0 = P.recalc, up0 = P.update, strike0 = P.strike;
  // the stat points go in while his numbers are worked out, then come back out (as Tempered does: jobs/tempering.js)
  P.recalc = function () {
    const s = G.save && G.save.stats, A = aspectsNow(), add = s ? Object.keys(ASPECT_STATS).filter(k => A[k]) : [];
    for (const k of add) s[k] += A[k];
    try { re0.call(this); } finally { for (const k of add) s[k] -= A[k]; }
    if (A.mana) this.maxMp += A.mana;
  };
  // the squad changed (deployed, recalled, a new lead, an exam): work his numbers out again
  P.update = function (dt) {
    const s = G.save, key = s && s.shadows ? (G.exam ? 'exam' : s.shadows.filter(q => q.deployed).map(q => q.type + q.grade + (q.lead ? '*' : '')).join()) : '';
    if (this.aspKey !== undefined && key !== this.aspKey) {
      const hp = this.maxHp, mp = this.maxMp;
      this.recalc();
      this.hp = clamp(this.hp + Math.max(0, this.maxHp - hp), 1, this.maxHp); this.mp = Math.min(this.maxMp, this.mp + Math.max(0, this.maxMp - mp));
    }
    this.aspKey = key;
    return up0.call(this, dt);
  };
  // counter, crit and heavy attack damage, Stagger dealt, and health won back (read in player.js strike)
  P.aspectHit = function (a, isSkill, fin, crit, dmg, stagger) {
    const A = aspectsNow();
    if (A.counter && (a.counter || this.kind === 'riposte' || this.counterT > 0)) dmg *= 1 + A.counter;
    if (A.critD && crit) dmg *= 1 + A.critD;
    if (A.heavy && fin && !isSkill) dmg *= 1 + A.heavy;
    if (A.stagger) stagger *= 1 + A.stagger;
    return [dmg, stagger];
  };
  P.strike = function (e, dmg, a, isSkill) {
    const r = strike0.call(this, e, dmg, a, isSkill), fin = a.finisher || (this.kind === 'smash' && !isSkill && !!a.id);
    if (r && r !== 'block' && fin && !isSkill && !a.echo && !this.dead) {
      const k = aspectOf('leech');
      if (k && G.simTime - (this.leechAt || -9) > 0.3) {
        this.leechAt = G.simTime;
        const n = Math.round(this.maxHp * k);
        if (n > 0 && this.hp < this.maxHp) { this.hp = Math.min(this.maxHp, this.hp + n); FX.text(this.x, this.y, '+' + n, '#8fe6a8', 12, 90); }
      }
    }
    return r;
  };
}
// the first time the shadows window is open with a shadow out (after its own tip): what the tier bonus is (ui/tutor.js)
if (typeof TUTS !== 'undefined') TUTS.wAspect = TUT_HOME.wAspect = { title: 'TIER BONUS', at: [512, 136, 696, 34], win: 'shadows',
  when: s => !!s.tut.wShadows && s.shadows.some(q => q.deployed),
  say: () => [`Every shadow in your squad gives a TIER BONUS: +${TIER_BONUS[0]} to every stat at Common, up to +${TIER_BONUS[4]} at Marshal. Whoever leads gives double.`, 'You keep it if the shadow falls. It shows in violet in STATUS.'] };
