'use strict';
// FIGHT AGAIN (docs/plan/09, 4.2): any gate boss he has beaten, from Pell's desk at home (the Mastery tab), Normal or Red,
// straight into its arena with no road. His own build and squad, three potions, no memories or boons. It pays nothing:
// no XP, salt, materials, feats, Arise or grades; those stay in the gates. It keeps a best time and a best Dominance for
// each boss, beside the gate's own records. FROM ACT II / III starts partway, to practise the part he dies in: a fight
// started partway keeps neither.

// Where each boss's acts begin, as a share of its health (each boss's own acts, in boss/*.js)
const AGAIN_ACTS = { ashfang: [1, 0.6, 0.25], bell: [1, 0.52], matron: [1, 0.62, 0.26], vael: [1, 0.7, 0.42], thole: [1, 0.6, 0.2], chiyo: [1, 0.55, 0.3], serpent: [1, 0.55, 0.4], twins: [1, 0.58], demon: [1, 0.65, 0.3] };
const ROMAN = ['', 'I', 'II', 'III'];
const gateOfBoss = type => Object.keys(GATES).find(id => GATES[id].boss === type);
const againKey = (type, red) => type + (red ? '.red' : '');

const Again = {
  red: false, act: 1,   // what the Mastery tab has picked

  can(s, type) { return !!AGAIN_ACTS[type] && !!gateOfBoss(type) && BOSSES[type].record(s).clears > 0; },
  canRed(s, type) { return RED_BOSSES.includes(type) && redRecord(s, type).clears > 0; },
  best(s, type, red) { return (s.again || {})[againKey(type, red)] || null; },

  // where it ends: back at the Bestiary if it was started there, at Pell's desk if not
  leave() { const from = G.again && G.again.from; G.again = null; if (from === 'bestiary') { Bestiary.tab = 'bosses'; Bestiary.enter(); } else Hub.enter('feats'); },
  back() { return G.again && G.again.from === 'bestiary' ? 'BACK TO THE BESTIARY' : 'RETURN HOME'; },
  start(type, red = false, act = 1, from = null) {
    if (!this.can(G.save, type)) return;
    red = !!red && this.canRed(G.save, type); act = clamp(act, 1, AGAIN_ACTS[type].length);
    G.gate = gateOfBoss(type); G.trial = null; G.exam = null; G.lab = null; G.yard = null; G.watch = null;
    G.again = { boss: type, red, act, on: false, from };
    G.redStart = red;
    startRun(gateNow().rooms.length - 1);
    G.player.potions = potionStart();
  },
  retry() { const A = G.again; if (A) this.start(A.boss, A.red, A.act, A.from); },
  label() { const A = G.again; return `${BOSSES[A.boss].name.toUpperCase()}${A.red ? '   RED' : ''}${A.act > 1 ? `   FROM ACT ${ROMAN[A.act]}` : ''}`; },

  // Once its entrance is over, a fight from Act II or III jumps there, the way the boss lab does (game.js: drawLab)
  step() {
    const A = G.again, b = G.boss;
    if (!A || A.on || !b || b.state === 'intro') return;
    A.on = true;
    if (A.act < 2) return;
    b.act = A.act; b.setIdx = 0; b.queue = [];
    BOSSES[b.type].labAct(b, A.act);
    b.hp = Math.min(b.hp, b.maxHp * (AGAIN_ACTS[b.type][A.act - 1] - 0.02));
  },

  // The boss is dead (game.js: onBossDead hands it here): a time and a Dominance, and nothing else
  won() {
    const run = G.run, s = G.save, A = G.again, type = A.boss, dom = calcDominance(run, type), whole = A.act === 1;
    const all = s.again || (s.again = {}), k = againKey(type, A.red), was = all[k] || { best: null, dom: 0, n: 0 };
    const res = { again: true, type, red: A.red, act: A.act, dom, time: run.time, whole };
    if (whole) {
      res.newBest = was.best === null || run.time < was.best;
      res.newDom = dom.total > was.dom;
      all[k] = { best: res.newBest ? run.time : was.best, dom: Math.max(was.dom, dom.total), n: was.n + 1 };
    } else all[k] = { ...was, n: was.n + 1 };
    G.results = res;
    writeSave();
    Sfx.intensity(false);
    G.sub = 'results'; G.hold = 0; G.lockInput = true;
  },
};

const onBossDead1 = onBossDead;
onBossDead = function () { if (G.again) { Again.won(); return; } onBossDead1(); };

function drawAgainResults(res) {
  const s = G.save, x = VW / 2 - 310, y = 70, w = 620, h = 560, B = BOSSES[res.type], now = Again.best(s, res.type, res.red) || { best: null, dom: 0 };
  box(0, 0, VW, VH, 'rgba(0,0,0,0.55)');
  panel(x, y, w, h, `${B.name.toUpperCase()}${res.red ? ', RED' : ''}: BEATEN AGAIN`);
  txt('TIME', x + 50, y + 96, 13, 'rgba(180,210,255,0.8)', 'left', 600, 3);
  txt(fmtTime(res.time), x + w - 50, y + 96, 18, '#ffffff', 'right', 800, 2);
  txt(res.whole ? `BEST ${now.best === null ? '-' : fmtTime(now.best)}${res.newBest ? '   NEW BEST' : ''}` : `FROM ACT ${ROMAN[res.act]}: A FIGHT STARTED PARTWAY KEEPS NO TIME`, x + w - 50, y + 120, 11, res.newBest ? '#ffd75a' : 'rgba(180,210,255,0.7)', 'right', 700, 1);
  txt('DOMINANCE', x + 50, y + 160, 14, '#cfeaff', 'left', 700, 4);
  res.dom.parts.forEach((pt, i) => {
    const yy = y + 186 + i * 24;
    txt(pt[0].toUpperCase(), x + 70, yy, 12, 'rgba(200,220,255,0.75)', 'left', 600, 2);
    txt('+' + pt[1], x + w - 50, yy, 13, pt[1] > 0 ? '#ffffff' : 'rgba(160,180,210,0.4)', 'right', 700);
  });
  const ty = y + 186 + res.dom.parts.length * 24 + 12;
  box(x + 50, ty - 20, w - 100, 2, '#2f66cc');
  txt('TOTAL', x + 70, ty + 4, 14, '#cfeaff', 'left', 700, 3);
  txt(`${res.dom.total}   ${GRADES[res.dom.grade].toUpperCase()}`, x + w - 50, ty + 4, 18, GRADE_COL[res.dom.grade], 'right', 800, 2);
  if (res.whole) txt(`BEST DOMINANCE ${now.dom}${res.newDom ? '   NEW BEST' : ''}`, x + w - 50, ty + 28, 11, res.newDom ? '#ffd75a' : 'rgba(180,210,255,0.7)', 'right', 700, 1);
  txt('NOTHING WAS EARNED. IT WAS PRACTICE.', VW / 2, ty + 64, 11, 'rgba(200,220,255,0.65)', 'center', 700, 1);
  if (btn(x + 50, y + h - 70, 240, 46, Again.back(), { size: Again.back().length > 12 ? 11 : undefined })) { Again.leave(); return; }
  if (btn(x + w - 290, y + h - 70, 240, 46, 'FIGHT AGAIN')) Again.retry();
}

// The Mastery tab's last row: FIGHT AGAIN, Normal or Red, from which act, and the bests
// (plan 21: with the Roll open, the same row has two modes, ONE BOSS and ALL IN A ROW, so replaying bosses is one place)
function drawAgainRow(x, y, w, type) {
  const s = G.save;
  if (Roll.open(s, false)) {
    const roll = Again.mode === 'roll';
    [['ONE BOSS', 'one'], ['ALL IN A ROW', 'roll']].forEach(([l, m], i) => { if (btn(x + 40 + i * 136, y + 74, 132, 26, l, { size: 10, gap: 1, active: (m === 'roll') === roll })) Again.mode = m; });
    if (roll) { drawRollRow(x + 40, y + 5, w - 80); return; }
  }
  if (!Again.can(s, type)) { txt('BEAT IT ONCE, AND YOU CAN FIGHT IT AGAIN FROM HERE', x + 50, y + 26, 11, 'rgba(160,180,210,0.6)', 'left', 700, 1); return; }
  const canRed = Again.canRed(s, type), red = Again.red && canRed, acts = AGAIN_ACTS[type].length, act = Math.min(Again.act, acts), b = Again.best(s, type, red);
  if (btn(x + 40, y, 190, 40, 'FIGHT AGAIN', { size: 14, active: true })) { Hub.win = false; Again.start(type, red, act); return; }
  tipFor(x + 40, y, 190, 40, () => [['Fight again', 'title'], ['Straight into its arena, with your own build and shadows and three potions.'], ['It pays nothing: no XP, Grave Salt, materials, challenges, Arise, shadow tiers or fight grades.'], ['It keeps a best time and a best Dominance. A fight from Act II or III keeps neither.', 'num']]);
  let bx = x + 244;
  if (canRed) { for (const [v, l] of [[false, 'NORMAL'], [true, 'RED']]) { if (btn(bx, y + 4, 70, 32, l, { size: 11, active: red === v })) Again.red = v; bx += 74; } bx += 8; }
  for (let a = 1; a <= acts; a++) {
    if (btn(bx, y + 4, 40, 32, ROMAN[a], { size: 11, active: act === a })) Again.act = a;
    tipFor(bx, y + 4, 40, 32, () => [[a === 1 ? 'From the start' : `From Act ${ROMAN[a]}`, 'title'], [a === 1 ? 'The whole fight. Its time and Dominance are kept.' : 'Starts partway, to practise it. Nothing is kept.']]);
    bx += 44;
  }
  txt(b ? `BEST ${b.best === null ? '-' : fmtTime(b.best)}   DOMINANCE ${b.dom}` : 'NOT FOUGHT AGAIN YET', x + w - 40, y + 26, 11, '#ffd88a', 'right', 700, 1);
}
