'use strict';
// Dispatch (docs/plan/09, 7.3): shadows he isn't taking go to work through the Low Gate at home, into a gate whose boss
// he has beaten. The better a shadow's grade, the more it brings back (the user's decision). Nothing runs on a clock:
// a party comes back the next time he comes home from a gate run in which he broke an anchor or killed the boss.
// No dice: the same party in the same gate always brings the same haul, and he sees it exactly before he sends them.

const DISPATCH = {
  carry: [1, 2, 3, 5, 8],   // what each grade carries: Common, Elite, Knight, Commander, Marshal
  salt: 0.035,              // of the gate's RUN_SALT for each point of carry
  saltMost: 0.4,            // and no more than this share of it for one party
  basicMost: 6,             // the gate's basic material: one for every two points of carry, and no more than this
  size: 3,                  // shadows in a party
};
// How many parties he can have out: one once he has passed the D-rank exam, two from C-rank.
const partiesFor = s => ((s.rank || 0) >= 2 ? 2 : (s.rank || 0) >= 1 ? 1 : 0);
// Where they can go: any gate whose boss he has beaten
const dispatchGates = s => Object.keys(GATES).filter(id => bossRec(s, GATES[id].boss).clears > 0);

// What one shadow carries in a gate: its grade's carry, or half of it (rounded down) under the gate's suggested level
function carryOf(sh, gate) {
  const c = DISPATCH.carry[sh.grade] || 1;
  return sh.level < (GATES[gate].level || 1) ? Math.floor(c / 2) : c;
}
// What a party brings back from a gate: { carry, salt, basic, mat }
function haulOf(s, gate, types) {
  const carry = types.reduce((k, t) => { const sh = s.shadows.find(q => q.type === t); return k + (sh ? carryOf(sh, gate) : 0); }, 0);
  const base = RUN_SALT[gate] || 120;
  return { carry, salt: Math.min(Math.floor(base * DISPATCH.salt * carry), Math.floor(base * DISPATCH.saltMost)), basic: Math.min(Math.floor(carry / 2), DISPATCH.basicMost), mat: GATE_BASIC[gate] };
}

// Sends a party. Any of them standing with him are called back first.
function sendParty(s, gate, types) {
  if (!types.length || s.away.length >= partiesFor(s) || !dispatchGates(s).includes(gate)) return false;
  for (const t of types) { const sh = s.shadows.find(q => q.type === t); if (sh && sh.deployed) recallShadow(s, sh); }
  s.away.push({ gate, types: [...types] });
  fixSquad(s);
  writeSave();
  return true;
}

// He did something in a gate that counts (an anchor broken, a boss killed): parties out come home with him next time.
function workDone() { if (!G.trial && !G.lab && !G.exam && !G.yard && !G.again && G.save.away && G.save.away.length) G.save.worked = true; }

// Called as he comes home. Returns what came back ([{ gate, types, salt, basic, mat }]), already added to his things.
function partiesHome(s) {
  if (!s.worked) return [];
  delete s.worked;
  const back = s.away.map(q => ({ ...q, ...haulOf(s, q.gate, q.types) }));
  for (const h of back) { s.mats.salt = (s.mats.salt || 0) + h.salt; if (h.basic && h.mat) addMat(s, h.mat, h.basic); }
  s.away = [];
  writeSave();
  return back;
}

// On load: no more parties than he may have, none with a type he no longer has or in a gate he hasn't cleared
function fixAway(s) {
  if (!Array.isArray(s.away)) s.away = [];
  s.away = s.away.filter(q => q && GATES[q.gate] && Array.isArray(q.types)).map(q => ({ gate: q.gate, types: q.types.filter(t => s.shadows.some(sh => sh.type === t)) }))
    .filter(q => q.types.length && bossRec(s, GATES[q.gate].boss).clears > 0).slice(0, Math.max(1, partiesFor(s)));
}

// ---------------------------------------------------------------- the Low Gate window

const LowGate = {
  on: false, gate: null, pick: [],

  open() {
    const s = G.save, gs = dispatchGates(s);
    this.on = true; this.pick = [];
    if (!gs.includes(this.gate)) this.gate = gs.includes(G.gate) ? G.gate : gs[gs.length - 1] || null;
    Sfx.play('ui');
  },
  close() { this.on = false; },

  update() {
    if (Bind.menu('back')) { Bind.eatMenu('back'); this.close(); Sfx.play('ui', 0.5); return; }
    const gs = dispatchGates(G.save), i = gs.indexOf(this.gate);
    if (gs.length > 1 && Bind.menu('left', true)) { this.gate = gs[(i + gs.length - 1) % gs.length]; Sfx.play('ui', 0.4); }
    if (gs.length > 1 && Bind.menu('right', true)) { this.gate = gs[(i + 1) % gs.length]; Sfx.play('ui', 0.4); }
  },

  // which of his shadows can go: not one already away
  free(s) { return s.shadows.filter(sh => !isAway(s, sh)).sort((a, b) => b.grade - a.grade || b.level - a.level || SHADOW_DEFS[b.type].cost - SHADOW_DEFS[a.type].cost); },

  draw() {
    const s = G.save, n = partiesFor(s), W = 1040, H = 560, X = (VW - W) / 2, Y = (VH - H) / 2 - 10;
    box(0, 0, VW, VH, 'rgba(4,2,14,0.72)');
    panel(X, Y, W, H, 'THE LOW GATE');
    txt('Shadows you don\'t take with you go to work in a gate you have cleared, and bring back what they find there.', X + W / 2, Y + 84, 12, '#b8a8e0', 'center', 600, 1);
    txt('They come home with you after your next gate run in which you break an anchor or kill the boss.', X + W / 2, Y + 102, 12, '#b8a8e0', 'center', 600, 1);
    if (btn(X + W - 130, Y + H - 56, 110, 36, 'CLOSE', { size: 13 })) { this.close(); return; }
    if (!n) { txt('IT OPENS WHEN YOU PASS THE D-RANK EXAM', X + W / 2, Y + H / 2, 16, '#8a9cc0', 'center', 700, 3); return; }

    // parties already out
    let y = Y + 128;
    s.away.forEach((q, i) => {
      const h = haulOf(s, q.gate, q.types);
      rowPlate(X + 30, y, W - 60, 64, 'violet');
      txt(`PARTY ${i + 1}  ·  AWAY IN ${GATES[q.gate].name.toUpperCase()}`, X + 50, y + 26, 13, '#e4d8ff', 'left', 700, 2);
      txt(q.types.map(t => SHADOW_DEFS[t].name).join(', '), X + 50, y + 48, 12, '#b49cff', 'left', 600, 0);
      txt(`BRINGING ${h.salt} GRAVE SALT${h.basic ? `   ${h.basic} ${MATS[h.mat].name.toUpperCase()}` : ''}`, X + W - 50, y + 26, 13, '#ffd88a', 'right', 700, 1);
      txt(s.worked ? 'COMING HOME WITH YOU' : 'BACK AFTER YOUR NEXT GATE RUN', X + W - 50, y + 48, 11, '#8a86a4', 'right', 700, 1);
      y += 74;
    });
    if (s.away.length >= n) {
      txt(n < 2 ? 'ONE PARTY AT A TIME AT D-RANK. A SECOND OPENS AT C-RANK' : 'BOTH PARTIES ARE OUT', X + W / 2, y + 40, 13, '#8a9cc0', 'center', 700, 2);
      return;
    }

    // a new party: where, who, and exactly what they'd bring
    const gs = dispatchGates(s);
    if (!gs.length) { txt('BEAT A GATE\'S BOSS TO SEND SHADOWS INTO IT', X + W / 2, y + 60, 14, '#8a9cc0', 'center', 700, 2); return; }
    txt(`PARTY ${s.away.length + 1}`, X + 50, y + 26, 13, '#e4d8ff', 'left', 700, 2);
    if (btn(X + 300, y + 6, 36, 30, '<', { size: 13, disabled: gs.length < 2 })) { this.gate = gs[(gs.indexOf(this.gate) + gs.length - 1) % gs.length]; Sfx.play('ui', 0.4); }
    txt(GATES[this.gate].name.toUpperCase(), X + 470, y + 27, 14, '#ffffff', 'center', 700, 2);
    if (btn(X + 604, y + 6, 36, 30, '>', { size: 13, disabled: gs.length < 2 })) { this.gate = gs[(gs.indexOf(this.gate) + 1) % gs.length]; Sfx.play('ui', 0.4); }
    txt(`SUGGESTED LEVEL ${GATES[this.gate].level || 1}`, X + 660, y + 27, 11, '#8fb4e8', 'left', 700, 1);
    y += 50;
    // his shadows, as cards: a tick to take one
    const list = this.free(s), cols = 4, cw = (W - 60 - (cols - 1) * 10) / cols, ch = 54;
    this.pick = this.pick.filter(t => list.some(sh => sh.type === t));
    list.slice(0, 12).forEach((sh, i) => {
      const cx = X + 30 + (i % cols) * (cw + 10), cy = y + Math.floor(i / cols) * (ch + 8), on = this.pick.includes(sh.type), full = !on && this.pick.length >= DISPATCH.size;
      if (btn(cx, cy, cw, ch, '', { active: on, disabled: full })) { if (on) this.pick = this.pick.filter(t => t !== sh.type); else this.pick.push(sh.type); Sfx.play('ui', 0.4); }
      txt(SHADOW_DEFS[sh.type].name.toUpperCase(), cx + 14, cy + 22, 12, full ? '#6c6690' : '#ffffff', 'left', 700, 1);
      txt(`${GRADES[sh.grade].toUpperCase()}  LV ${sh.level}${sh.deployed ? '  WITH YOU' : ''}`, cx + 14, cy + 40, 10, full ? '#5a5478' : GRADE_COL[sh.grade], 'left', 700, 0);
      const c = carryOf(sh, this.gate);
      txt(`CARRY ${c}`, cx + cw - 12, cy + 22, 11, c ? '#ffd88a' : '#8a6a6a', 'right', 700, 0);
      tipFor(cx, cy, cw, ch, () => [[SHADOW_DEFS[sh.type].name, 'title'], [`${GRADES[sh.grade]} carries ${DISPATCH.carry[sh.grade]}.${sh.level < (GATES[this.gate].level || 1) ? ` Under this gate's suggested level (${GATES[this.gate].level}), half: ${c}.` : ''}`, 'num'], ...(sh.deployed ? [['It is with you now. Sending it calls it back.']] : [])]);
    });
    if (list.length > 12) txt(`AND ${list.length - 12} MORE`, X + W - 40, y + 3 * (ch + 8) + 14, 10, '#8a86a4', 'right', 700, 0);
    // what they'd bring
    const h = haulOf(s, this.gate, this.pick), by = Y + H - 56;
    txt(this.pick.length ? `${this.pick.length} OF ${DISPATCH.size}  ·  CARRY ${h.carry}` : `PICK UP TO ${DISPATCH.size}`, X + 40, by + 24, 13, '#c8b4ff', 'left', 700, 1);
    if (this.pick.length) {
      txt(`THEY WILL BRING ${h.salt} GRAVE SALT${h.basic ? `  AND ${h.basic} ${MATS[h.mat].name.toUpperCase()}` : ''}`, X + 300, by + 24, 13, '#ffd88a', 'left', 700, 1);
      tipFor(X + 290, by, 420, 34, () => [['The haul', 'title'], [`Grave Salt: ${DISPATCH.salt * 100}% of ${RUN_SALT[this.gate]} for each point of carry, at most ${Math.floor(RUN_SALT[this.gate] * DISPATCH.saltMost)}.`, 'num'], [`${MATS[h.mat].name}: one for every two points of carry, at most ${DISPATCH.basicMost}.`, 'num'], ['Never keepsakes or broken parts. Those come only from fights you win.'], [`While away they earn ${AWAY_XP * 100}% of your XP.`, 'num']]);
    }
    if (btn(X + W - 260, by, 120, 36, 'SEND', { size: 14, disabled: !this.pick.length })) {
      if (sendParty(s, this.gate, this.pick)) { Sfx.play('reform'); Hub.sync(false); Hub.partyOut(); this.pick = []; }
    }
  },
};
