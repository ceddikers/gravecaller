'use strict';
// Aspects (docs/plan/17 section 6; the user's idea): every shadow in the squad gives the hunter a bonus, so the squad
// helps finish a build. A boss shadow gives a large one that grows with its grade; a small type gives a small fixed
// one (once for the type, however many bodies it stands as). Whoever leads counts double. It counts from the moment the
// shadow is in the squad and stays when it falls (the user, 2026-12-07), so losing one doesn't weaken him twice.
// Not in exams, like bonds.
//   kinds: str agi vit int (stat points), mana (max mana), counter (counter damage), critD (crit damage),
//          leech (health won back by a heavy attack that lands), stagger (Stagger dealt), cd (skill cooldowns shorter),
//          heavy (heavy attack damage)

const ASPECTS = {
  // boss shadows, Common to Marshal
  ashfang: { k: 'agi', v: [3, 4, 5, 7, 9] },
  bell: { k: 'vit', v: [3, 4, 5, 7, 9] },
  matron: { k: 'int', v: [3, 4, 5, 7, 9] },
  thole: { k: 'str', v: [3, 4, 5, 7, 9] },
  vael: { k: 'counter', v: [0.08, 0.1, 0.12, 0.16, 0.2] },
  chiyo: { k: 'critD', v: [0.08, 0.1, 0.12, 0.16, 0.2] },
  serpent: { k: 'leech', v: [0.01, 0.012, 0.015, 0.02, 0.025] },
  twinHale: { k: 'stagger', v: [0.06, 0.08, 0.1, 0.13, 0.16] },
  twinHollow: { k: 'cd', v: [0.04, 0.05, 0.06, 0.08, 0.1] },
  vorn: { k: 'heavy', v: [0.05, 0.06, 0.08, 0.1, 0.12] },
  // small shadows: one fixed bonus a type, themed by where they come from
  fangling: { k: 'agi', v: 1 }, ridgeback: { k: 'vit', v: 1 },                                   // the kennel
  thrall: { k: 'vit', v: 1 }, acolyte: { k: 'int', v: 1 }, toller: { k: 'mana', v: 10 },        // the chapel
  weaver: { k: 'int', v: 1 }, clutch: { k: 'agi', v: 1 }, spiderling: { k: 'agi', v: 1 },        // the hollow
  oathblade: { k: 'str', v: 1 }, oathlance: { k: 'critD', v: 0.03 }, watchman: { k: 'stagger', v: 0.03 }, bearer: { k: 'vit', v: 1 },
  hookman: { k: 'str', v: 1 }, prentice: { k: 'cd', v: 0.02 },                                   // the yard
  leaper: { k: 'counter', v: 0.04 }, warden: { k: 'vit', v: 1 }, imp: { k: 'str', v: 1 }, golem: { k: 'heavy', v: 0.03 },
  stormling: { k: 'agi', v: 1 }, eel: { k: 'leech', v: 0.004 },
};
const ASPECT_CD_MOST = 0.3;   // skill cooldowns never more than this much shorter
const ASPECT_STATS = { str: 'Strength', agi: 'Agility', vit: 'Vitality', int: 'Intellect' };

// One shadow's Aspect, as a number (before the lead's double)
function aspectOne(sh) {
  const A = ASPECTS[sh.type];
  if (!A) return 0;
  return Array.isArray(A.v) ? A.v[clamp(sh.grade | 0, 0, A.v.length - 1)] : A.v;
}
// Every Aspect he has now: { str: 3, critD: 0.1, ... }, empty in an exam
function aspectsNow(save = G.save) {
  const o = {};
  if (!save || !save.shadows || G.exam) return o;
  const lead = leadOf(save.shadows);
  for (const sh of save.shadows) {
    if (!sh.deployed || !ASPECTS[sh.type]) continue;
    const k = ASPECTS[sh.type].k;
    o[k] = (o[k] || 0) + aspectOne(sh) * (sh === lead ? 2 * (save.talents && save.talents.kin === true ? SV.kin : 1) : 1);
  }
  // Second Aspect (Sovereign): the best-graded boss shadow he owns that isn't out, at half
  const spare = save.talents && save.talents.second === true ? secondAspect(save) : null;
  if (spare) { const k = ASPECTS[spare.type].k; o[k] = (o[k] || 0) + aspectOne(spare) * 0.5; }
  // Lone Monarch (Vessel): with no shadows deployed, one boss shadow's Aspect of his choice, at its grade
  const solo = loneAspect(save);
  if (solo) { const k = ASPECTS[solo.type].k; o[k] = (o[k] || 0) + aspectOne(solo); }
  for (const k in ASPECT_STATS) if (o[k]) o[k] = Math.floor(o[k]);
  if (o.cd) o.cd = Math.min(ASPECT_CD_MOST, o.cd);
  return o;
}
const aspectOf = k => aspectsNow()[k] || 0;
const secondAspect = save => save.shadows.filter(sh => !sh.deployed && ASPECTS[sh.type] && Array.isArray(ASPECTS[sh.type].v)).sort((a, b) => (b.grade | 0) - (a.grade | 0))[0] || null;
// the boss shadows he could pick for Lone Monarch: his best grade of each type
const loneChoices = save => {
  const best = {};
  for (const sh of save.shadows || []) if (ASPECTS[sh.type] && Array.isArray(ASPECTS[sh.type].v) && (!best[sh.type] || (sh.grade | 0) > (best[sh.type].grade | 0))) best[sh.type] = sh;
  return Object.keys(ASPECTS).filter(t => best[t]).map(t => best[t]);
};
const loneAspect = save => save.talents && save.talents.lone === true && save.loneAsp && !save.shadows.some(q => q.deployed) ? loneChoices(save).find(q => q.type === save.loneAsp) || null : null;
// in words: '+3 Agility', '+10% crit damage'
function aspectSay(k, v) {
  const pc = Math.round(v * 1000) / 10 + '%';
  if (ASPECT_STATS[k]) return `+${v} ${ASPECT_STATS[k]}`;
  return {
    mana: `+${v} mana`, counter: `+${pc} counter damage`, critD: `+${pc} crit damage`, leech: `a heavy attack that lands wins back ${pc} of your health`,
    stagger: `+${pc} Stagger dealt`, cd: `skill cooldowns ${pc} shorter`, heavy: `+${pc} heavy attack damage`,
  }[k];
}
// For the squad screen: what this shadow gives, and how it grows
function aspectRow(sh, lead) {
  const A = ASPECTS[sh.type];
  if (!A) return null;
  const v = aspectOne(sh), leads = sh === lead;
  return {
    text: `${aspectSay(A.k, v)}${leads ? `, doubled while it leads (${aspectSay(A.k, v * 2)})` : ''}`,
    tip: () => [['Aspect', 'title'], ['Every shadow in your squad gives you this, from the moment it is deployed, and you keep it if it falls. Whoever leads gives double. Not in exams.'],
      ...(Array.isArray(A.v) ? GRADES.map((g, i) => [`${g}: ${aspectSay(A.k, A.v[i])}`, i === sh.grade ? 'num' : 'text']) : [['The same at every grade.', 'num']])],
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
// the first time the shadows window is open with a shadow out (after its own tip): what Aspects are (ui/tutor.js)
if (typeof TUTS !== 'undefined') TUTS.wAspect = TUT_HOME.wAspect = { title: 'ASPECTS', at: [512, 136, 696, 34], win: 'shadows',
  when: s => !!s.tut.wShadows && s.shadows.some(q => q.deployed && ASPECTS[q.type]),
  say: () => ['Every shadow in your squad also gives you an ASPECT: stat points or a bonus, shown on its card. Whoever leads gives double.', 'You keep it if the shadow falls. The stat points show in violet in STATUS.'] };
