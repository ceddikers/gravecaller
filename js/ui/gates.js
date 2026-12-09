'use strict';
// The gate picker (docs/plan/09, section 5.3): what the main gate at home opens. Every gate at once, by rank, with the
// exams in the list where they fall, so the next thing to do is always in one place. Each card: its name, its rank and
// the level it suits, its boss (dim until beaten), and small marks once he has beaten it: best time, feats out of
// five, and the boss's shadow and its grade if he raised it. A gate with a Red version has a red tab; a gate whose
// boss is beaten has START ON FLOOR 3. A locked gate says what opens it.

const GatePicker = {
  on: false, sel: null,

  open() { this.on = true; const L = this.list(); this.sel = L.find(c => c.kind === 'gate' && c.id === G.gate) || L.find(c => this.can(c)) || L[0]; Sfx.play('ui'); },
  close() { this.on = false; },

  // the cards, in order: each rank's gates, then the exam that leads out of that rank
  // Only what he may know of is shown (no spoilers, the user 2026-12-05): gates he can enter or has beaten, and the
  // exam waiting for his rank. Locked gates, and how many there are, stay hidden until they open.
  list() {
    if (!this.cards) {
      const out = [];
      for (const r of [0, 1, 2]) {
        Object.keys(GATES).filter(id => gateRank(id) === r).forEach(id => out.push({ kind: 'gate', id, rank: r, boss: GATES[id].boss }));
        Object.keys(EXAMS).filter(k => EXAMS[k].rank === r + 1).forEach(k => out.push({ kind: 'exam', id: k, rank: r, boss: EXAMS[k].boss }));
      }
      this.cards = out;
    }
    const s = G.save;
    return this.cards.filter(c => this.can(c) || bossRec(s, c.boss).clears > 0 || (c.kind === 'exam' && EXAMS[c.id].rank === (s.rank || 0) + 1));
  },
  // whether he can go through it now
  can(c) {
    const s = G.save;
    if (c.kind === 'gate') return gateOpen(s, c.id);
    const E = EXAMS[c.id];
    return E.open(s) && (examPast(s, c.id) ? !!E.again : (s.rank || 0) + 1 === E.rank);
  },
  red(c) { const s = G.save; return c.kind === 'gate' && redOpen(s, c.id) && !!(G.settings.red || {})[c.id]; },

  go(c) {
    if (!this.can(c)) { Sfx.play('deny'); return; }
    this.close();
    if (c.kind === 'exam') { Loading.go(Loading.exam(c.id), () => startExam(c.id)); return; }
    G.gate = c.id;
    const red = this.red(c);
    Loading.go(Loading.gate(c.id, red), () => { if (red) RedGate.start(); else startRun(); });
  },

  update() {
    const L = this.list(), i = Math.max(0, L.indexOf(this.sel));
    if (Bind.menu('back')) { Bind.eatMenu('back'); this.close(); Sfx.play('ui'); return; }
    let j = i;
    if (Bind.menu('down', true)) j = Math.min(L.length - 1, i + 1);
    if (Bind.menu('up', true)) j = Math.max(0, i - 1);
    // across: the nearest card in the next rank's column
    const col = d => { const r = L[i].rank + d, inR = L.filter(c => c.rank === r); if (!inR.length) return i; const k = L.filter(c => c.rank === L[i].rank).indexOf(L[i]); return L.indexOf(inR[Math.min(k, inR.length - 1)]); };
    if (Bind.menu('right', true)) j = col(1);
    if (Bind.menu('left', true)) j = col(-1);
    if (j !== i) { this.sel = L[j]; Sfx.play('ui', 0.4); if (L[j].kind === 'gate' && this.can(L[j])) G.gate = L[j].id; }
    if (Bind.menu('ok', true)) this.go(this.sel);
  },

  draw() {
    const s = G.save, L = this.list(), CW = 380, CH = 84, X0 = (VW - CW * 3 - 40) / 2, Y0 = 112;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.72)');
    txt('THE GATES', VW / 2, 52, 30, '#e4f2ff', 'center', 800, 5);
    txt(`${rankOf(s)}-RANK HUNTER   LEVEL ${s.level}`, VW / 2, 76, 12, '#a4bce4', 'center', 600, 3, 'line');
    ['E-RANK', 'D-RANK', 'C-RANK'].forEach((r, k) => { if (L.some(c => c.rank === k)) txt(r, X0 + k * (CW + 20) + CW / 2, Y0 - 12, 12, '#8fb4e8', 'center', 700, 3); });
    const row = {};
    for (const c of L) {
      const k = (row[c.rank] = (row[c.rank] || 0) + 1) - 1, x = X0 + c.rank * (CW + 20), y = Y0 + k * (CH + 8);
      this.card(c, x, y, CW, CH);
    }
    // the one picked: its own buttons
    const c = this.sel, by = VH - 82, can = this.can(c);
    if (c.kind === 'gate' && redOpen(s, c.id)) {
      const reds = G.settings.red || (G.settings.red = {}), red = !!reds[c.id];
      [['NORMAL', false], ['RED', true]].forEach(([label, on], i) => { if (btn(VW / 2 - 330 + i * 106, by + 8, 102, 30, label, { size: 10, gap: 1, active: red === on })) { reds[c.id] = on; writeSettings(); Sfx.play(on ? 'marked' : 'gift', 0.5); } });
    }
    if (c.kind === 'gate' && !this.red(c) && can && deepOpen(s, c.id) && tickBox(VW / 2 + 270, by + 15, 'START ON FLOOR 3', !!G.settings.deep)) { G.settings.deep = !G.settings.deep; writeSettings(); }
    const label = c.kind === 'exam' ? (examPast(s, c.id) ? EXAMS[c.id].again : EXAMS[c.id].name) : this.red(c) ? 'ENTER RED GATE' : 'ENTER GATE';
    if (btn(VW / 2 - 110, by, 220, 46, label, { size: label.length > 14 ? 12 : 16, disabled: !can })) { this.go(c); return; }
    if (btn(30, by + 6, 120, 34, 'BACK', { size: 12 })) { this.close(); return; }
    if (c.kind === 'gate' && this.red(c)) tipFor(VW / 2 - 110, by, 220, 46, () => [['Red Gate', 'title'], ['The gate reopened a rank up: its third floor alone, then its boss.'], [`Its enemies have ${Math.round((RED.foeHp - 1) * 100)}% more health and hit ${Math.round((RED.foeDmg - 1) * 100)}% harder. Every hall has a marked one, and every anchor must break.`], [`The boss has ${Math.round((RED.bossHp - 1) * 100)}% more health, hits ${Math.round((RED.bossDmg - 1) * 100)}% harder, and has moves of his own.`], ['What you gather is held until the boss dies. Leave and it is lost.'], [`Pays ${RED.pay}x XP and Grave Salt. Only a Red kill can raise a Marshal (${GRADE_MIN[4]} Dominance).`, 'num']]);
  },

  card(c, x, y, w, h) {
    // a locked card has no marks, so what opens it can take two lines
    const room = x + w - 12 - (x + 92), sub2 = (t, col) => txtWrap(t, x + 92, y + 44, room, 10, col, 'left', 1, 16);
    const s = G.save, can = this.can(c), on = this.sel === c, beat = bossRec(s, c.boss).clears > 0;
    if (btn(x, y, w, h, '', { active: on })) { if (on && can) { this.go(c); return; } this.sel = c; if (c.kind === 'gate' && can) G.gate = c.id; Sfx.play('ui', 0.4); }
    // exam bosses are never shadows, so they have no face to cut: their plate carries the rank it leads to
    if (c.kind === 'exam') { stamp(portraitPlate(beat ? (on ? 'pick' : 'normal') : 'dim'), x + 6, y + 6); txt(['', 'D', 'C', 'B'][EXAMS[c.id].rank], x + 42, y + 56, 34, beat || can ? '#ffe8a8' : '#56607e', 'center', 800, 0); }
    else {
      drawPortrait(c.boss, x + 6, y + 6, beat ? (on ? 'pick' : 'normal') : 'dim');
      if (!portraitSprite(c.boss)) txt('?', x + 42, y + 56, 34, '#56607e', 'center', 800, 0);
    }
    const tx = x + 92, red = this.red(c);
    if (c.kind === 'gate') {
      const g = GATES[c.id];
      txt((red ? 'RED ' : '') + g.name.toUpperCase(), tx, y + 26, txtWidth(g.name.toUpperCase(), 15, 2) > w - 110 ? 12 : 15, red ? '#ff8a90' : can ? '#ffffff' : '#7886a8', 'left', 700, 2);
      if (can) txt(g.rank + (g.level ? `   LEVEL ${g.level}+` : ''), tx, y + 44, 10, '#a4bce4', 'left', 600, 1);
      else sub2((s.clears ? g.how : 'Beat Ashfang, then pass the exam').toUpperCase(), '#ffd75a');
      if (redOpen(s, c.id)) diamond(x + w - 14, y + 14, 4, red ? '#ff5a64' : '#8a3a44');
    } else {
      const E = EXAMS[c.id], past = examPast(s, c.id);
      txt(E.place, tx, y + 26, 15, can ? '#ffe8a8' : '#7886a8', 'left', 700, 2);
      if (past || can) txt(past ? (E.done || 'PASSED') : E.name, tx, y + 44, 10, past ? '#8fd0a0' : '#ffd75a', 'left', 600, 1);
      else sub2((c.id === 'D' ? 'Beat Ashfang to take it' : 'Beat the last D-rank gate to take it').toUpperCase(), '#ffd75a');
      if (can && !past) diamond(x + w - 14, y + 14, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
    }
    // what he has done there
    if (beat) {
      const R = bossRec(s, c.boss), feats = featsOf(c.boss), got = feats.filter(f => s.feats[f.id]).length, sh = s.shadows.find(q => q.type === c.boss);
      const bits = [R.best ? `BEST ${fmtTime(R.best)}` : 'BEATEN', feats.length ? `CHALLENGES ${got}/${feats.length}` : null, bestGrade(s, c.boss) >= 0 ? `FIGHT GRADE ${FGRADE.names[bestGrade(s, c.boss)]}` : null].filter(Boolean);
      txt(bits.join('   '), tx, y + 66, 10, '#c8b4ff', 'left', 600, 0);
      // his shadow of it, and its grade, in the corner
      if (sh) { const gr = GRADES[sh.grade].toUpperCase(); txt(gr, x + w - 12, y + 66, 10, '#b89cff', 'right', 700, 0); diamond(x + w - 26 - txtWidth(gr, 10, 0), y + 62, 3, '#8a5cff'); }
    }
  },
};
