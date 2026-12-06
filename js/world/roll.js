'use strict';
// The Roll, titles and scarf colours (docs/plan/09-home-runs-red-gates.md, part C, build 8).
// THE ROLL: every gate boss he has beaten, in the order of the gates, one after another, from Pell's desk (the Mastery
// tab). One life. Health carries from fight to fight; three potions to start and one more after each kill; his shadows
// come back whole for each fight. No memories or boons. It keeps how far he got, the whole time and each boss's split,
// with the best of each. The first time through gives a title and a new colour for his scarf. A Red Roll opens once
// every Red boss he can reach is beaten on Red, with its own title and colour. Nothing else is paid.
// Each fight is a FIGHT AGAIN (world/again.js) with G.roll set, so it pays nothing either.

const ROLL_ORDER = ['ashfang', 'bell', 'matron', 'vael', 'thole', 'chiyo', 'serpent'];
// least: how many bosses before it opens. breath: the pause between fights. most: the most potions he can carry in it
const ROLL_AT = { least: 4, breath: 4, most: 6 };
const ROLL_PRIZE = {
  normal: { title: 'Rollcalled', scarf: 'ash' },
  red: { title: 'Red Ledger', scarf: 'ember' },
};
// Scarf colours, dark to light, for each art style. The scarf is the one thing every outfit keeps.
const SCARVES = {
  ash: { name: 'ASH', A: ['#2c2c36', '#7c7e8c', '#e0e2ec'], B: ['#3c3c4a', '#9a9eb0', '#ffffff'] },
  ember: { name: 'EMBER', A: ['#120206', '#6a0a16', '#e0343e'], B: ['#200408', '#941626', '#ff7070'] },
};
// A title for each gate boss whose five feats are all done
const BOSS_TITLES = { ashfang: 'Packbreaker', bell: 'Hourkeeper', matron: 'Silkcutter', vael: 'Oathtaker', thole: 'Stairwalker', chiyo: 'Petalfall', serpent: 'Sheathbreaker', twins: 'Gallowsbreaker', demon: 'Moonbreaker' };

const Titles = {
  give(s, t) { s.titles = s.titles || []; if (s.titles.includes(t)) return false; s.titles.push(t); return true; },
  // Any title he has earned and doesn't have yet (some come from old saves). Returns the new ones.
  sweep(s) {
    const got = [];
    for (const [type, t] of Object.entries(BOSS_TITLES)) if (BOSSES[type] && featsOf(type).length && allFeats(s, type) && this.give(s, t)) got.push(t);
    for (const [g, L] of Object.entries(LOST)) if (Lost.found(s, g).length >= L.hunters.length && this.give(s, L.title)) got.push(L.title);
    if (s.title && !(s.titles || []).includes(s.title)) s.title = null;
    return got;
  },
  // what each one is for, for its tip
  why(t) {
    const b = Object.keys(BOSS_TITLES).find(k => BOSS_TITLES[k] === t);
    if (b) return `All five of ${BOSSES[b].name}'s challenges`;
    const f = RED_FEATS.find(q => q.title === t);
    if (f) return f.desc;
    const g = Object.keys(LOST).find(k => LOST[k].title === t);
    if (g) return `Every hunter of ${LOST[g].party.toLowerCase()} found`;
    if (t === ROLL_PRIZE.normal.title) return 'The Roll, all the way through';
    if (t === ROLL_PRIZE.red.title) return 'The Red Roll, all the way through';
    if (typeof YARD !== 'undefined' && t === YARD.title) return 'All six drills in the yard';
    return '';
  },
};

// Things he can wear on his back. Each is won in a fight, and none shows anywhere until he has it.
const BACKS = { wing: { name: 'PALE WINGS', why: "From Eschar's left wing, torn off after you broke it." } };
const Backs = {
  give(id) {
    const s = G.save; s.backs = s.backs || [];
    if (s.backs.includes(id)) return;
    s.backs.push(id); writeSave();
    G.toast = { text: `${BACKS[id].name}: WEAR THEM FROM YOUR STATUS AT HOME`, t: 6 };
  },
};

// His look, with the scarf he has chosen, and what he wears on his back
const gearStyle2 = gearStyle;
gearStyle = function () {
  let k = gearStyle2();
  const c = G.save && G.save.scarf, S = SCARVES[c], bk = G.save && G.save.back;
  if (S && HUNTER_PAL[k]) {
    const st = G.settings.style === 'B' ? 'B' : 'A', key = `${k}|scarf:${c}:${st}`;
    if (!HUNTER_PAL[key]) { const { chars, R, ...own } = HUNTER_PAL[k]; void chars; void R; HUNTER_PAL[key] = { ...own, scarf: S[st] }; }
    k = key;
  }
  if (BACKS[bk] && HUNTER_PAL[k]) {
    const key = `${k}|back:${bk}`;
    if (!HUNTER_PAL[key]) { const { chars, R, ...own } = HUNTER_PAL[k]; void chars; void R; HUNTER_PAL[key] = { ...own, back: bk }; }
    k = key;
  }
  return k;
};

// ---------------------------------------------------------------- the Roll

const Roll = {
  key: red => (red ? 'red' : 'normal'),
  list(s, red) { return ROLL_ORDER.filter(t => (red ? RED_BOSSES.includes(t) && Again.canRed(s, t) : Again.can(s, t))); },
  // the Red bosses he can reach: their Red Gate is open to him
  reach(s) { return RED_BOSSES.filter(t => { const g = gateOfBoss(t); return g && redOpen(s, g); }); },
  open(s, red) {
    if (!red) return this.list(s, false).length >= ROLL_AT.least;
    const R = this.reach(s);
    return R.length >= 2 && R.every(t => redRecord(s, t).clears > 0);
  },
  rec(s, red) { const all = s.roll || (s.roll = {}), k = this.key(red); return all[k] || (all[k] = { far: 0, best: null, splits: {}, done: 0 }); },

  start(red = false) {
    const s = G.save;
    if (!this.open(s, red)) return;
    G.roll = { red, list: this.list(s, red), i: 0, time: 0, splits: [], hp: null, potions: 3, ended: false };
    this.fight();
  },
  fight() {
    const R = G.roll, t = R.list[R.i];
    Again.start(t, R.red, 1, 'roll');
    const p = G.player;
    if (R.hp !== null) { p.hp = clamp(R.hp, 1, p.maxHp); p.hpLag = p.hp; }
    p.potions = R.potions;
  },
  // a boss of the Roll is dead
  won() {
    const R = G.roll, run = G.run, p = G.player;
    R.splits.push(run.time); R.time += run.time;
    R.hp = p.hp; R.potions = Math.min(ROLL_AT.most, p.potions + 1);
    R.i++;
    this.note(R.i);
    Sfx.intensity(false);
    if (R.i >= R.list.length) { this.finish(); return; }
    G.sub = 'rollBreak'; G.rollT = 0; G.lockInput = true;
  },
  // how far, and the best split of each boss he has beaten in it
  note(far) {
    const R = G.roll, s = G.save, rec = this.rec(s, R.red);
    rec.far = Math.max(rec.far, far);
    R.splits.forEach((v, i) => { const t = R.list[i]; if (rec.splits[t] === undefined || v < rec.splits[t]) rec.splits[t] = v; });
    writeSave();
  },
  finish() {
    const R = G.roll, s = G.save, rec = this.rec(s, R.red), P = ROLL_PRIZE[this.key(R.red)], first = !rec.done;
    const res = { rollDone: true, red: R.red, time: R.time, splits: R.splits.slice(), list: R.list.slice(), newBest: rec.best === null || R.time < rec.best, first, prize: first ? P : null };
    rec.best = res.newBest ? R.time : rec.best; rec.done++;
    if (first) { Titles.give(s, P.title); s.scarves = s.scarves || []; if (!s.scarves.includes(P.scarf)) s.scarves.push(P.scarf); }
    R.ended = true;
    G.results = res;
    writeSave();
    G.sub = 'results'; G.hold = 0; G.lockInput = true;
    Sfx.play('levelup');
  },
  // between fights: a breath, then the next one
  step(dt) {
    if (G.sub !== 'rollBreak') return;
    G.rollT += dt;
  },
  next() { if (G.roll && G.sub === 'rollBreak') { G.lockInput = false; this.fight(); } },
  end() { G.roll = null; },
};

// Fight Again's own hooks, for a fight of the Roll
{
  const won0 = Again.won.bind(Again), leave0 = Again.leave.bind(Again), label0 = Again.label.bind(Again), back0 = Again.back.bind(Again), retry0 = Again.retry.bind(Again);
  Again.won = () => (G.roll ? Roll.won() : won0());
  Again.leave = () => { Roll.end(); leave0(); };
  Again.back = () => (G.roll ? 'RETURN HOME' : back0());
  Again.retry = () => (G.roll ? Roll.start(G.roll.red) : retry0());
  Again.label = () => (G.roll ? `THE ${G.roll.red ? 'RED ' : ''}ROLL   ${G.roll.i + 1} OF ${G.roll.list.length}   ${BOSSES[G.roll.list[G.roll.i]].name.toUpperCase()}` : label0());
}
// (he died: how far he got is kept)
{
  const dead0 = onPlayerDeath;
  onPlayerDeath = function () { if (G.roll && !G.roll.ended) { G.roll.ended = true; Roll.note(G.roll.i); } dead0(); };
}

// ---------------------------------------------------------------- on screen

// The pause between two fights of the Roll
function drawRollBreak() {
  const R = G.roll, s = G.save, rec = Roll.rec(s, R.red), x = VW / 2 - 300, y = 110, w = 600, h = 470, next = R.list[R.i];
  box(0, 0, VW, VH, `rgba(2,3,12,${Math.min(0.8, G.rollT * 2)})`);
  panel(x, y, w, h, `THE ${R.red ? 'RED ' : ''}ROLL`);
  R.list.forEach((t, i) => {
    const yy = y + 86 + i * 30, done = i < R.splits.length, b = rec.splits[t];
    txt(`${i + 1}. ${BOSSES[t].name.toUpperCase()}`, x + 50, yy, 13, done ? '#ffffff' : i === R.i ? '#ffd27a' : 'rgba(180,200,230,0.5)', 'left', 700, 2);
    if (done) txt(fmtTime(R.splits[i]), x + w - 170, yy, 13, '#ffffff', 'right', 700, 1);
    txt(b === undefined ? '-' : `BEST ${fmtTime(b)}`, x + w - 50, yy, 11, 'rgba(255,216,138,0.75)', 'right', 700, 1);
  });
  const ly = y + 86 + R.list.length * 30 + 14;
  box(x + 50, ly - 16, w - 100, 2, '#2f66cc');
  txt('SO FAR', x + 50, ly + 8, 13, '#cfeaff', 'left', 700, 3);
  txt(fmtTime(R.time), x + w - 170, ly + 8, 15, '#ffffff', 'right', 800, 1);
  txt(`HEALTH ${Math.round(R.hp)}   POTIONS ${R.potions}`, VW / 2, ly + 46, 12, '#9fd0ff', 'center', 700, 2);
  const ready = G.rollT > 1;
  if (btn(VW / 2 - 140, y + h - 66, 280, 44, `ON TO ${BOSSES[next].name.toUpperCase()}`, { size: 12, disabled: !ready })) Roll.next();
  else if (G.rollT > ROLL_AT.breath + 6) Roll.next();
}

// When the Roll is over: the time, each split against the best
function drawRollResults(res) {
  const s = G.save, rec = Roll.rec(s, res.red), x = VW / 2 - 310, y = 70, w = 620, h = 560;
  box(0, 0, VW, VH, 'rgba(0,0,0,0.6)');
  panel(x, y, w, h, `THE ${res.red ? 'RED ' : ''}ROLL: ALL THE WAY THROUGH`);
  res.list.forEach((t, i) => {
    const yy = y + 96 + i * 30;
    txt(BOSSES[t].name.toUpperCase(), x + 50, yy, 13, '#ffffff', 'left', 700, 2);
    txt(fmtTime(res.splits[i]), x + w - 170, yy, 13, '#ffffff', 'right', 700, 1);
    txt(`BEST ${fmtTime(rec.splits[t])}`, x + w - 50, yy, 11, res.splits[i] <= rec.splits[t] ? '#ffd75a' : 'rgba(255,216,138,0.7)', 'right', 700, 1);
  });
  const ty = y + 96 + res.list.length * 30 + 20;
  box(x + 50, ty - 18, w - 100, 2, '#2f66cc');
  txt('WHOLE TIME', x + 50, ty + 8, 14, '#cfeaff', 'left', 700, 3);
  txt(fmtTime(res.time), x + w - 50, ty + 8, 20, '#ffffff', 'right', 800, 1);
  txt(res.newBest ? 'NEW BEST' : `BEST ${fmtTime(rec.best)}`, x + w - 50, ty + 32, 11, res.newBest ? '#ffd75a' : 'rgba(180,210,255,0.7)', 'right', 700, 1);
  if (res.prize) {
    txt(`TITLE EARNED: ${res.prize.title.toUpperCase()}`, VW / 2, ty + 74, 13, '#ffd75a', 'center', 800, 2);
    txt(`A NEW SCARF: ${SCARVES[res.prize.scarf].name}. WEAR IT FROM YOUR STATUS AT HOME`, VW / 2, ty + 98, 11, '#ffd75a', 'center', 700, 1);
  } else txt('NOTHING ELSE WAS EARNED. ONLY THE TIME', VW / 2, ty + 74, 11, 'rgba(200,220,255,0.65)', 'center', 700, 1);
  if (btn(x + 50, y + h - 70, 240, 46, 'RETURN HOME')) { Again.leave(); return; }
  if (btn(x + w - 290, y + h - 70, 240, 46, 'ROLL AGAIN')) Roll.start(res.red);
}

// In the Mastery tab, top right: the Roll, Normal or Red, and its bests
function drawRollRow(x, y, w) {
  const s = G.save, n = Roll.list(s, false).length, red = Roll.open(s, true);
  if (!Roll.open(s, false)) {
    txt(`THE ROLL: BEAT ${ROLL_AT.least} GATE BOSSES TO OPEN IT (${n} SO FAR)`, x, y + 20, 10, 'rgba(160,180,210,0.6)', 'left', 700, 1);
    return;
  }
  const r = Roll.rec(s, false);
  if (btn(x, y, 150, 30, 'THE ROLL', { size: 12, active: true })) { Hub.win = false; Roll.start(false); return; }
  tipFor(x, y, 150, 30, () => [['The Roll', 'title'], [`Every gate boss you have beaten, one after another: ${Roll.list(s, false).map(t => BOSSES[t].name).join(', ')}.`], ['One life. Your health carries over. Three potions, and one more after each kill.'], ['It pays nothing. The first time through gives a title and a new scarf colour.'], [r.best === null ? `Furthest so far: ${r.far} of ${n}` : `Best time: ${fmtTime(r.best)}`, 'num']]);
  let bx = x + 158;
  if (red) {
    const q = Roll.rec(s, true);
    if (btn(bx, y, 90, 30, 'RED', { size: 12 })) { Hub.win = false; Roll.start(true); return; }
    tipFor(bx, y, 90, 30, () => [['The Red Roll', 'title'], [`Every Red boss you have beaten on Red: ${Roll.list(s, true).map(t => BOSSES[t].name).join(', ')}.`], ['The same rules, and its own title and scarf.'], [q.best === null ? `Furthest so far: ${q.far} of ${Roll.list(s, true).length}` : `Best time: ${fmtTime(q.best)}`, 'num']]);
    bx += 98;
  }
  txt(r.best === null ? `FURTHEST ${r.far} OF ${n}` : `BEST ${fmtTime(r.best)}`, bx, y + 20, 11, '#ffd88a', 'left', 700, 1);
}

// In the status window at home: the title he wears (click one to wear it, again to take it off), and his scarf
function drawTitleRow(x, y, w) {
  const s = G.save, T = s.titles || [], sc = ['', ...(s.scarves || [])];
  txt('TITLE', x, y + 18, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
  let bx = x + 64;
  if (!T.length) txt('None yet. Challenges, Red Gates, lost parties, the yard and the Roll give them.', bx, y + 18, 11, 'rgba(180,210,255,0.5)', 'left', 600, 0);
  for (const [k, t] of T.entries()) {
    const bw = Math.ceil(txtWidth(t.toUpperCase(), 10, 1) / 2) * 2 + 18;
    if (bx + bw > x + w - (sc.length > 1 ? 170 : 0) - ((s.backs || []).length ? 30 * ((s.backs || []).length + 1) + 60 : 0) - (k < T.length - 1 ? 60 : 0)) { txt(`+${T.length - k} MORE`, bx, y + 18, 10, '#ffd88a', 'left', 700, 1); break; }
    if (btn(bx, y + 2, bw, 24, t.toUpperCase(), { size: 10, gap: 1, active: s.title === t })) { s.title = s.title === t ? null : t; writeSave(); }
    tipFor(bx, y + 2, bw, 24, () => [[t, 'title'], [Titles.why(t)], [s.title === t ? 'Worn. Click to take it off.' : 'Click to wear it: it shows under your name.']]);
    bx += bw + 6;
  }
  // what he wears on his back
  const bk = s.backs || [], bw = bk.length ? 30 * (bk.length + 1) + 50 : 0;
  if (bk.length) {
    let px = x + w - bw;
    txt('BACK', px, y + 18, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
    px += 50;
    for (const id of ['', ...bk]) {
      const on = (s.back || '') === id;
      if (btn(px, y + 2, 26, 24, id ? '' : '-', { active: on, size: 11 }) && !on) { s.back = id || null; writeSave(); }
      if (id) drawBackIcon(px + 13, y + 14, id);
      tipFor(px, y + 2, 26, 24, () => [[id ? BACKS[id].name : 'NOTHING ON YOUR BACK', 'title'], ...(id ? [[BACKS[id].why]] : []), [on ? 'Worn.' : 'Click to wear it.']]);
      px += 30;
    }
  }
  if (sc.length < 2) return;
  // the scarf: his own, or one the Roll gave him
  let sx = x + w - bw - 30 * sc.length - 54;
  txt('SCARF', sx, y + 18, 11, 'rgba(180,210,255,0.7)', 'left', 600, 2);
  sx += 54;
  for (const c of sc) {
    const S = SCARVES[c], col = S ? S[G.settings.style === 'B' ? 'B' : 'A'][1] : (HUNTER_PAL[G.settings.style] || HUNTER_PAL.A).scarf[1], on = (s.scarf || '') === c;
    if (btn(sx, y + 2, 26, 24, '', { active: on }) && !on) { s.scarf = c || null; writeSave(); }
    box(sx + 6, y + 8, 14, 12, col);
    tipFor(sx, y + 2, 26, 24, () => [[S ? `${S.name} SCARF` : 'YOUR OWN SCARF', 'title'], [on ? 'Worn.' : 'Click to wear it.']]);
    sx += 30;
  }
}

// A small picture of a thing for his back, on its button
function drawBackIcon(cx, cy, id) {
  if (id !== 'wing') return;
  for (const sd of [-1, 1]) {
    const X = v => cx + sd * v;
    box(Math.min(X(2), X(9)), cy - 6, 7, 3, '#e2ded6'); box(Math.min(X(4), X(9)), cy - 3, 5, 4, '#cbc7c4'); box(Math.min(X(5), X(8)), cy + 1, 3, 4, '#aca7aa');
    box(Math.min(X(1), X(3)), cy - 5, 2, 2, '#8c1822');
  }
}

// The title he wears, under his name: at home (the corner with his level) and on the title screen
const wornTitle = () => (G.save && G.save.title ? G.save.title.toUpperCase() : '');

// Coming home: any title earned and not yet given (all five feats of a boss, a whole lost party)
{
  const enter0 = Hub.enter.bind(Hub);
  Hub.enter = function (...a) {
    const r = enter0(...a), got = G.save ? Titles.sweep(G.save) : [];
    if (got.length) { writeSave(); G.toast = { text: `TITLE EARNED: ${got.map(t => t.toUpperCase()).join(', ')}`, t: 5 }; }
    return r;
  };
}
