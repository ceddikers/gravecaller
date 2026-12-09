'use strict';
// Buffs and debuffs (the user, 2026-12-05: "a buff/debuff bar ... boss buffs itself or has a debuff from the
// player. buff/debuff for player too"). A row of small marks under the boss's bar and one over the hunter's health.
// Gold edge: a buff. Red edge: a debuff. The dark that grows from the top is the time that has gone; the number is
// its stacks. The mouse over one says what it does.
//
// Each status: { id, kind: 'buff' | 'debuff', icon, name, get(x) -> null or { left?, max?, n? }, say(x, s) }.
// left: seconds left (none for one that lasts until something ends it). max: its whole time (else the longest
// left seen since it began, so a refresh fills it again). A new boss adds its own with BOSSES[type].status(b),
// which returns finished ones ({ id, kind, icon, name, left, max, n, say: string }), and a new thing that can be
// on the hunter is pushed onto STATUS.you.

// how much harder a boss hits from winding up and from enrage together
const rageTotal = b => (1 + 0.1 * (b.enrage || 0)) * (b.rageStage ? Enrage.k(b) : 1) - 1;
const STATUS = {
  // ---- on the hunter
  you: [
    { id: 'counter', kind: 'buff', icon: 'swords', name: 'OPENING', get: p => (p.counterT > 0 ? { left: p.counterT, max: 1.8 } : null),
      say: () => `A perfect dodge. Your hits are critical hits for a moment.${hasMem('reply') ? ` (REPLY: a heavy attack now deals ${pctOf(MEM.reply.k - 1)} more.)` : ''}` },
    { id: 'frenzy', kind: 'buff', icon: 'up', col: 'red', name: 'BLOODRUSH', get: p => { const l = hasMem('frenzy') ? (p.frenzy || []).filter(t => t > G.simTime) : []; return l.length ? { left: Math.max(...l) - G.simTime, max: MEM.frenzy.time, n: l.length } : null; },
      say: (p, s) => `You attack ${pctOf(MEM.frenzy.per * s.n)} faster. Each enemy that dies adds ${pctOf(MEM.frenzy.per)}, up to ${MEM.frenzy.most} times.` },
    { id: 'rush', kind: 'buff', icon: 'up', col: 'orange', name: 'ADRENALINE', get: p => (hasMem('rush') && p.rushT > G.simTime ? { left: p.rushT - G.simTime, max: MEM.rush.time } : null),
      say: () => `You attack ${pctOf(MEM.rush.k - 1)} faster.` },
    { id: 'flurry', kind: 'buff', icon: 'slash', col: 'cyan', name: 'FLURRY', get: p => { const l = hasMem('flurry') ? (p.flurry2 || []).filter(t => t > G.simTime) : []; return l.length ? { left: Math.max(...l) - G.simTime, max: MEM.flurry.time, n: l.length } : null; },
      say: (p, s) => `You attack ${pctOf(MEM.flurry.per * s.n)} faster and your light attacks deal ${pctOf(MEM.flurry.per * s.n)} more.` },
    { id: 'momentum', kind: 'buff', icon: 'dash', col: 'blue', name: 'MOMENTUM', get: p => { const l = hasMem('momentum') ? (p.dashes || []).filter(t => G.simTime - t <= MEM.momentum.time) : []; return l.length ? { left: Math.max(...l) + MEM.momentum.time - G.simTime, max: MEM.momentum.time, n: Math.min(MEM.momentum.most, l.length) } : null; },
      say: (p, s) => `Your next light attack deals ${pctOf(MEM.momentum.per * s.n)} more.` },
    { id: 'tempo', kind: 'buff', icon: 'up', col: 'green', name: 'DEADLY TEMPO', get: p => (tal('tempo') && p.tempo > 0 ? { n: p.tempo } : null),
      say: (p, s) => `You move and attack ${pctOf(TN.tempo.k * s.n)} faster. Being hit, or leaving the room, ends it.` },
    { id: 'howl', kind: 'buff', icon: 'fang', col: 'orange', name: 'HOWL', get: p => (p.howlT > G.simTime ? { left: p.howlT - G.simTime } : null),
      say: () => `Your wolf's howl: you move and attack ${pctOf(SIGS.ashfang.you)} faster.` },
    { id: 'footing', kind: 'buff', icon: 'shield', col: 'tan', name: 'STEADY', get: p => (p.kdGuard > 0 && !p.dead ? { left: p.kdGuard, max: KNOCK.guard * p.kdGuardK() } : null),
      say: () => "You just got up. You can't be knocked down again until this runs out. Hits still hurt and push you." },
    { id: 'poise', kind: 'buff', icon: 'shield', col: 'violet', name: 'POISE', get: p => (hasMem('poise') && p.poised ? {} : null), say: () => MEMS.poise.say() },
    { id: 'blossom', kind: 'buff', icon: 'up', col: 'pink', name: 'BLOSSOM', get: p => (wears('blossom') && p.blossomT > G.simTime ? { left: p.blossomT - G.simTime, max: GEAR.blossom.time } : null),
      say: () => `Your next heavy attack deals ${pctOf(GEAR.blossom.k - 1)} more.` },
    { id: 'venom', kind: 'debuff', icon: 'drop', col: 'lime', name: 'POISONED', get: p => { const q = G.projectiles.find(t => typeof SpVenom !== 'undefined' && t instanceof SpVenom && t.e === p && !t.dead); return q && q.n ? { left: q.left, max: SP_VENOM.last, n: q.n } : null; },
      say: (p, s) => `You lose ${pctOf(SP_VENOM.k * s.n / SP_VENOM.tick)} of your health each second. A potion doesn't end it; stepping out of the venom does, in time.` },
  ],

  // ---- on a boss (or anything else, though only the boss's row is shown)
  foe: [
    // (plan 21: one row for a boss getting stronger. WOUND UP, +10% a step each time it goes round its attacks again,
    // used to be a row of its own beside this one; the number is now the two together.)
    { id: 'enrage', kind: 'buff', icon: 'flame', col: 'orange', name: 'ENRAGED', get: b => { const st = b.rageStage || 0, w = b.enrage || 0; if (!st && !w) return null; return { n: Math.round(rageTotal(b) * 100), col: st > ENRAGE.steps ? 'red' : 'orange' }; },
      say: b => { const st = b.rageStage || 0, w = b.enrage || 0, frenzy = st > ENRAGE.steps;
        if (frenzy) return `IN A FRENZY. It moves and hits ${pctOf(rageTotal(b))} harder and barely rests between attacks.`;
        return `It hits ${pctOf(rageTotal(b))} harder.` + (w ? ' It winds up more each time it goes round its attacks again, and half of that goes at each new phase.' : '')
          + (st ? ` The fight has gone long: it moves faster too. ${st < ENRAGE.steps ? `Every ${ENRAGE.step} s it grows angrier` : 'It grows no angrier now'}, and at ${fmtTime(b.rageAt * ENRAGE.frenzy)} it goes into a frenzy.` : ''); } },
    { id: 'weak', kind: 'debuff', icon: 'down', col: 'violet', name: 'WEAKENED', get: b => (b.weakT > G.simTime ? { left: b.weakT - G.simTime, max: MEM.falter.time } : null),
      say: () => `It deals ${pctOf(1 - MEM.falter.k)} less damage to you. (FALTER)` },
    { id: 'slow', kind: 'debuff', icon: 'glass', col: 'tan', name: 'SLOWED', get: b => (b.webT > G.simTime && b.webK < 1 ? { left: b.webT - G.simTime } : null),
      say: b => `It moves and attacks ${pctOf(1 - b.webK)} slower.` },
    { id: 'bleed', kind: 'debuff', icon: 'drop', col: 'red', name: 'BLEEDING', get: b => { const q = G.projectiles.find(t => t instanceof Bleed && t.e === b && !t.dead); return q ? { left: Math.max(0, GEAR.tooth.time - q.t), max: GEAR.tooth.time } : null; },
      say: () => 'It loses health over time. Another bleed tears this one open at once.' },
    { id: 'venom', kind: 'debuff', icon: 'drop', col: 'lime', name: 'POISONED', get: b => { const q = G.projectiles.find(t => t instanceof Venom && t.e === b && !t.dead); return q && q.n ? { left: Math.max(0, GEAR.fang.life - q.t), max: GEAR.fang.life, n: q.n } : null; },
      say: () => 'It loses health over time. More poison adds stacks.' },
    { id: 'doom', kind: 'debuff', icon: 'eye', col: 'red', name: 'DOOM MARK', get: b => { const q = b.doomM && !b.doomM.dead ? b.doomM : null; return q ? { left: Math.max(0, MEM.doom.time - q.t), max: MEM.doom.time } : null; },
      say: () => `When it runs out it bursts for ${pctOf(MEM.doom.k)} of all the damage you dealt meanwhile.` },
    { id: 'crack', kind: 'debuff', icon: 'crack', col: 'stone', name: 'CRACKED', get: b => (b.crackT > G.simTime ? { left: b.crackT - G.simTime, max: MEM.crack.time } : null),
      say: () => `Your light attacks on it deal ${pctOf(MEM.crack.k - 1)} more and wear its parts ${pctOf(MEM.crack.part - 1)} faster.` },
    { id: 'cuts', kind: 'debuff', icon: 'slash', col: 'white', name: 'CUTS', get: b => (b.cutsT > G.simTime && b.cuts > 0 ? { left: b.cutsT - G.simTime, max: MEM.cuts.time, n: b.cuts } : null),
      say: () => `At ${MEM.cuts.need} cuts they all open at once.` },
    { id: 'exposed', kind: 'debuff', icon: 'target', col: 'gold', name: 'EXPOSED', get: b => (b.pred && b.pred.till > G.simTime ? { left: b.pred.till - G.simTime, max: TN.predator.time } : null),
      say: () => 'Your hits on the exposed part are always critical hits. (PREDATOR)' },
    { id: 'slip', kind: 'debuff', icon: 'target', col: 'cyan', name: 'SLIPSTREAM', get: b => (b.slipT > G.simTime ? { left: b.slipT - G.simTime, max: TN.slip } : null),
      say: () => 'Your next hit on it counts as from behind, wherever you stand.' },
    { id: 'crossed', kind: 'debuff', icon: 'slash', col: 'violet', name: 'CROSSED', get: b => (b.crossedT > G.simTime ? { left: b.crossedT - G.simTime, max: TN.crossed.time } : null),
      say: () => `Countered: it takes ${pctOf(TN.crossed.k[gradeOf('vorn')] - 1)} more damage from you. (CROSSED BLADES)` },
    { id: 'tied', kind: 'debuff', icon: 'thread', col: 'white', name: 'TIED', get: b => (b.tieT > G.simTime ? { left: b.tieT - G.simTime, max: BONDS.matron.time } : null),
      say: () => 'A heavy attack on it is shared with everything it is tied to. (COMMON THREAD)' },
  ],

  seen: new Map(),   // the longest time left seen for each, since it began
};

// What is on something now, buffs first
function statusesOf(who, x) {
  const out = [];
  for (const S of STATUS[who]) {
    let s = null;
    try { s = S.get(x); } catch (err) { s = null; }
    if (!s) continue;
    out.push({ ...S, ...s, col: s.col || S.col, say: () => S.say(x, s) });
  }
  if (who === 'foe' && x.type && BOSSES[x.type] && BOSSES[x.type].status) for (const s of BOSSES[x.type].status(x) || []) out.push({ ...s, say: () => s.say });
  // (a time with no whole length: measured against the most there has been since it began)
  const keep = new Set();
  for (const s of out) {
    if (s.left === undefined) continue;
    const key = who + s.id;
    keep.add(key);
    const was = STATUS.seen.get(key);
    const top = !was || s.left > was.last + 0.05 ? Math.max(s.left, s.max || 0) : was.top;
    STATUS.seen.set(key, { top, last: s.left });
    if (!s.max) s.max = top;
  }
  for (const k of STATUS.seen.keys()) if (k.startsWith(who) && !keep.has(k)) STATUS.seen.delete(k);
  return out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'buff' ? -1 : 1));
}

// ---------------------------------------------------------------- the marks

// 10 x 10, in letters: a its colour, b its dark, w white, k black (each gets a dark line round it)
const STATUS_ART = {
  up: ['....aa....', '...aaaa...', '..aawwaa..', '.aaw..waa.', 'bb......bb', '....aa....', '...aaaa...', '..aawwaa..', '.aaw..waa.', 'bb......bb'],
  down: ['....aa....', '....aa....', '....aa....', '....aw....', '.a..aw..a.', '.aa.aw.aa.', '..aaaaaa..', '...aaaa...', '....bb....', '..........'],
  flame: ['....a.....', '...aa..a..', '...awa.aa.', '..awwaaaa.', '..awwwwaa.', '.aawwwwaa.', '.awwwwwwa.', '.awwwwwwa.', '.baawwaab.', '..bbaabb..'],
  drop: ['....aa....', '....aa....', '...aaaa...', '...awaa...', '..awaaaa..', '..awaaaa..', '.aaaaaaab.', '.aaaaaabb.', '..baaabb..', '...bbbb...'],
  eye: ['..........', '..aaaaaa..', '.ab....ba.', 'ab..aa..ba', 'a..awwa..a', 'a..awwa..a', 'ab..aa..ba', '.ab....ba.', '..aaaaaa..', '..........'],
  target: ['...aaaa...', '..a....a..', '.a..aa..a.', 'a..a..a..a', 'a.a.ww.a.a', 'a.a.ww.a.a', 'a..a..a..a', '.a..aa..a.', '..a....a..', '...aaaa...'],
  slash: ['........w.', '.......wa.', '....w.wa..', '...wawa...', '..wawa..w.', '.wawa..wa.', '.awa..wa..', '.a...wa...', '....wa....', '....a.....'],
  dash: ['..........', 'a...a.....', 'aa..aa....', '.aa..aa...', '..aw..aw..', '..aw..aw..', '.aa..aa...', 'aa..aa....', 'a...a.....', '..........'],
  crack: ['.bbbbbbbb.', 'baaaakaaab', 'baaaakaaab', 'baaakaaaab', 'baakkaaaab', 'bakaakaaab', 'baaaaakaab', 'baaaaakkab', 'baaaaaaakb', '.bbbbbbbb.'],
  glass: ['bbbbbbbbbb', '.awwwwwwa.', '..awwwwa..', '...awwa...', '....aa....', '....aa....', '...a..a...', '..a.ww.a..', '.awwwwwwa.', 'bbbbbbbbbb'],
  thread: ['w........w', '.a......a.', '..a....a..', '...a..a...', '....aa....', '....aa....', '...a..a...', '..a....a..', '.a......a.', 'w........w'],
  shield: ['.aaaaaaaa.', 'awwwwwwwwa', 'awaaaaaawa', 'awaaaaaawa', 'awaaaaaawa', '.awaaaawa.', '.awaaaawa.', '..awaawa..', '...awwa...', '....bb....'],
  swords: ['w........w', 'aw......wa', '.aw....wa.', '..aw..wa..', '...awwa...', '...awwa...', '..bw..wb..', '.bb....bb.', 'bk......kb', 'k........k'],
  fang: ['.aaaaaaaa.', 'aaaaaaaaab', 'baaaaaaabb', '.ww....ww.', '.ww....ww.', '.ww....ww.', '..w....w..', '..w....w..', '..........', '..........'],
};
const STATUS_COL = {
  red: ['#ff5a6a', '#8c0c1c'], orange: ['#ff9a4a', '#a8481c'], cyan: ['#a8ecff', '#3f8cff'], blue: ['#5fa8ff', '#1c3f9c'],
  green: ['#8affb8', '#2aa860'], violet: ['#9a6cff', '#4a2aa8'], pink: ['#ff9cc4', '#a02c64'], lime: ['#c8f05a', '#4c8418'],
  tan: ['#d8b898', '#785448'], stone: ['#d4def0', '#7484a8'], white: ['#e4ecff', '#7484a8'], gold: ['#ffe08a', '#c08a34'],
};
function statusArt(icon, col = 'white') {
  return uiArt(`status${icon}${col}`, 12, 12, R => {
    const rows = STATUS_ART[icon] || STATUS_ART.up, [a, b] = STATUS_COL[col] || STATUS_COL.white;
    const at = (x, y) => (rows[y] && rows[y][x] && rows[y][x] !== '.' ? rows[y][x] : null);
    for (let y = -1; y <= 10; y++) for (let x = -1; x <= 10; x++) {
      const ch = at(x, y);
      if (ch) R(x + 1, y + 1, 1, 1, ch === 'a' ? a : ch === 'b' ? b : ch === 'w' ? '#ffffff' : '#140a34');
      else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) R(x + 1, y + 1, 1, 1, '#03040f');
    }
  });
}

// A row of marks. align: 'left' from x, or 'center' on x. Returns how wide it was.
const ST_W = 30, ST_GAP = 4;
function drawStatusRow(list, x, y, align = 'left') {
  if (!list.length) return 0;
  const w = list.length * (ST_W + ST_GAP) - ST_GAP;
  let at = Math.round(align === 'center' ? x - w / 2 : x);
  for (const s of list) {
    const edge = s.kind === 'buff' ? '#ffd75a' : '#ff5a6a', gone = s.left !== undefined && s.max ? clamp(1 - s.left / s.max, 0, 1) : 0;
    box(at, y, ST_W, ST_W, '#04050f');
    box(at + 2, y + 2, ST_W - 4, ST_W - 4, edge);
    box(at + 4, y + 4, ST_W - 8, ST_W - 8, s.kind === 'buff' ? '#1c1a10' : '#1e0a12');
    stamp(statusArt(s.icon, s.col), at + 3, y + 3);
    // (the time that has gone darkens it from the top; the last second blinks)
    const g = Math.round((ST_W - 8) * gone / 2) * 2;
    if (g > 0) { ctx.globalAlpha = 0.62; box(at + 4, y + 4, ST_W - 8, g, '#04050f'); ctx.globalAlpha = 1; }
    if (s.left !== undefined && s.left < 1 && Math.floor(G.time * 8) % 2) { ctx.globalAlpha = 0.4; box(at + 2, y + 2, ST_W - 4, ST_W - 4, '#04050f'); ctx.globalAlpha = 1; }
    if (s.n > 1) txt(String(s.n), at + ST_W - 2, y + ST_W + 2, 11, '#ffffff', 'right', 800, 0, 'line');
    tipFor(at, y, ST_W, ST_W, () => [[s.name, 'title'], [(s.kind === 'buff' ? 'BUFF' : 'DEBUFF') + (s.n > 1 ? `  x${s.n}` : '') + (s.left !== undefined ? `  -  ${s.left.toFixed(1)} s left` : ''), 'num'], [s.say()]]);
    at += ST_W + ST_GAP;
  }
  return w;
}

// The boss's: a diamond right of its bar that fills toward its enrage, and its row under the bar
function drawBossStatus(b, bx, by, bw, under) {
  const at = Enrage.left(b);
  if (at !== null) {
    const x = bx + bw + 58, y = by + 7, on = b.rageStage > 0, frenzy = b.rageStage > ENRAGE.steps, pulse = on && Math.floor(G.time * (frenzy ? 6 : 3)) % 2;
    diamond(x, y, 8, frenzy ? (pulse ? '#ffffff' : '#ff3a2a') : on ? (pulse ? '#ffb070' : '#ff7a3a') : '#c0603a', '#04050f', on ? 1 : clamp((b.rageClock || 0) / b.rageAt, 0, 1), '#20100a');
    tipFor(x - 12, y - 12, 24, 24, () => on ? [[frenzy ? 'FRENZY' : 'ENRAGED', 'title'], [`It moves and hits ${pctOf(Enrage.k(b) - 1)} harder.`], [frenzy ? 'It barely rests between attacks now.' : `At ${fmtTime(b.rageAt * ENRAGE.frenzy)} of fighting it goes into a frenzy.`, 'num']]
      : [['ENRAGE', 'title'], [`In ${Math.ceil(at)} s of fighting it becomes enraged: faster, and it hits harder. It grows angrier every ${ENRAGE.step} s after.`], ['The clock stops while it is not fighting.', 'num']]);
  }
  drawStatusRow(statusesOf('foe', b), VW / 2, under, 'center');
}

// The hunter's, over his health
function drawHunterStatus(p, hx, hy) { drawStatusRow(statusesOf('you', p), hx, hy - 62, 'left'); }
