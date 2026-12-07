'use strict';
// The hunter's licence (the user, 2026-12-05: "a hunter rank card could be cool"). From HUNTER CARD in the System window
// at home: his rank in a big letter, his level, path and title, what he has done, and him, standing, in a frame. Only
// counts of what he has done, never what is still to come (no totals: no spoilers).

const RANK_COL = { E: ['#b8c0d0', '#5c6478'], D: ['#8affb8', '#2a8a58'], C: ['#7fc8ff', '#2a5cb8'], B: ['#c4a0ff', '#5a3aa8'], A: ['#ffd75a', '#a8781c'], S: ['#ff7a7a', '#a02436'] };

const HunterCard = {
  on: false, t: 0, hero: null, acc: 0,
  open() { this.on = true; this.t = 0; this.hero = null; Sfx.play('wheel'); },
  close() { this.on = false; Sfx.play('ui', 0.5); },
  // (Hub.update calls this first while it's open: true means the key was its)
  update() {
    if (!this.on) return false;
    if (Bind.menu('back') || Bind.pressed('status')) { Bind.eatMenu('back'); Bind.eat('status'); this.close(); }
    return true;
  },
  // A licence number from the save, the same every time
  number(s) {
    if (!s.licence) { s.licence = String(Math.floor(1000 + Math.random() * 9000)) + '-' + String(Math.floor(100000 + Math.random() * 900000)); writeSave(); }
    return s.licence;
  },
  // what he has done: [label, value], only what is worth a line
  facts(s) {
    const beaten = Object.keys(BOSSES).filter(b => bossBeaten(s, b)).length, red = (s.titles || []).length;
    const best = [...(s.shadows || [])].sort((a, b) => (b.grade - a.grade) || (b.level - a.level))[0];
    const out = [
      ['LEVEL', String(s.level)],
      // (his path only once he has chosen one: before that, nothing hints that there are paths)
      ...(s.job && JOB_INFO[s.job] ? [['PATH', JOB_INFO[s.job].name]] : []),
      ['BOSSES SLAIN', String(beaten)],
      ['GATES CLEARED', String(s.clears || 0)],
      ['SHADOWS', `${(s.shadows || []).length} RAISED   ·   ${cmdOf(s)} COMMAND`],
    ];
    if (best) out.push(['STRONGEST SHADOW', `${(best.name || SHADOW_DEFS[best.type].name).toUpperCase()}   ${GRADES[best.grade].toUpperCase()}   LV ${best.level}`]);
    // his shadows' Aspects that aren't stat points (those show in violet on the stats along the foot: shadows/aspects.js)
    const A = typeof aspectsNow === 'function' ? aspectsNow(s) : {}, pc = v => Math.round(v * 1000) / 10 + '%';
    const extra = Object.keys(A).filter(k => !ASPECT_STATS[k] && A[k]).map(k => ({ mana: `+${A[k]} MANA`, counter: `+${pc(A[k])} COUNTER`, critD: `+${pc(A[k])} CRIT DMG`, leech: `${pc(A[k])} HEAVY LEECH`, stagger: `+${pc(A[k])} STAGGER`, cd: `-${pc(A[k])} COOLDOWNS`, heavy: `+${pc(A[k])} HEAVY` }[k]));
    if (extra.length) out.push(['ASPECTS', extra.slice(0, 3).join('   ·   ')]);
    if (s.kin && Object.keys(s.kin).length) out.push(['GRAVE KIN', `${Object.keys(s.kin).length} FOUND`]);   // (jobs/powers.js)
    out.push(['MEMORIES FOUND', String((s.mems || []).length)]);
    if (gradePct(s)) out.push(['FIGHT GRADES', `+${gradePct(s)}% ALL STATS`]);   // (boss/grade.js)
    if (red) out.push(['TITLES', String(red)]);
    return out;
  },

  // Him, standing and breathing, facing out of the card (as the title screen does it)
  portrait(w, h) {
    if (!this.hero) { this.hero = new Player(); this.hero.place(700, 700, 0); }
    const p = this.hero, aim = { x: p.x + 40, y: p.y + 120 };
    this.acc = Math.min(this.acc + 1 / 60, 0.1);
    const keepRoom = G.room, keepTime = G.simTime;
    while (this.acc >= STEP) { this.acc -= STEP; p.readInput({ mx: 0, my: 0, aim }); p.update(STEP); }
    G.room = keepRoom; G.simTime = keepTime;
    const c = this.pc || (this.pc = document.createElement('canvas'));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false;
    const J = p.rig.lerpJ(1), rx = scrX(J.root.x, J.root.y), ry = scrY(J.root.x, J.root.y);
    g.setTransform(ART_S, 0, 0, ART_S, Math.round(w / 2 - rx * ART_S), Math.round(h - 6 - ry * ART_S));
    try { renderBiped(g, J, gearStyle(), { rig: p.rig, rest: 1, rim: '#8cc4ff', light: { shade: 0.06, L: 0.35, R: 0.35 } }); } catch (e) { /* (no picture is better than no card) */ }
    return c;
  },

  draw() {
    if (!this.on) return;
    const s = G.save, rank = rankOf(s), [rc, rd] = RANK_COL[rank] || RANK_COL.E;
    this.t += 1 / 60;
    const k = easeOut(clamp(this.t / 0.25, 0, 1));
    box(0, 0, VW, VH, `rgba(2,3,12,${0.7 * k})`);
    const w = 820, h = 470, x = Math.round((VW - w) / 2 / 2) * 2, y = Math.round(((VH - h) / 2 + (1 - k) * 30) / 2) * 2;
    ctx.globalAlpha = k;
    // the card: a dark plate, a rank-coloured edge, a header band
    box(x - 4, y - 4, w + 8, h + 8, '#03040f'); box(x - 2, y - 2, w + 4, h + 4, rd); box(x, y, w, h, '#0b1230');
    stamp(ditherArt(`card${rank}`, w / 2, h / 2, rd, (px, py) => 0.35 * (1 - py / (h / 2)) * (0.6 + 0.4 * (1 - px / (w / 2))), 8), x, y);
    box(x, y, w, 46, '#060a20'); box(x, y + 46, w, 2, rd);
    txt('HUNTER ASSOCIATION', x + 24, y + 30, 14, '#ffffff', 'left', 800, 4);
    txt('HUNTER LICENCE', x + w - 24, y + 30, 12, rc, 'right', 800, 4);
    // his picture
    const fx = x + 28, fy = y + 70, fw = 220, fh = 300;
    box(fx - 2, fy - 2, fw + 4, fh + 4, rd); box(fx, fy, fw, fh, '#060a1c');
    stamp(ditherArt('cardback', fw / 2, fh / 2, '#3a5ca8', (px, py) => 0.55 * (py / (fh / 2)), 8), fx, fy);
    const pic = this.portrait(72, 96);
    inPixels(M => { const X = Math.round(M.a * (fx + fw / 2) + M.e - pic.width * 1.5), Y = Math.round(M.d * (fy + fh - 6) + M.f - pic.height * 3); ctx.drawImage(pic, X, Y, pic.width * 3, pic.height * 3); });
    txt(`NO. ${this.number(s)}`, fx + fw / 2, fy + fh + 26, 10, '#8aa0c8', 'center', 700, 2);
    // name, title, rank
    const tx = x + 280;
    txt('GRAVECALLER', tx, y + 104, 30, '#ffffff', 'left', 800, 4);
    txt(wornTitle() || 'NO TITLE WORN', tx, y + 128, 11, wornTitle() ? '#ffd88a' : '#5c6890', 'left', 700, 3);
    // the rank, big, in a diamond
    const bx = x + w - 96, by = y + 150;
    diamond(bx, by, 48, rd, '#03040f'); diamond(bx, by, 40, '#0b1230', rd);
    txt(rank, bx + 2, by + 22, 56, rc, 'center', 800, 0, 'line');
    txt(`${rank}-RANK`, bx, by + 72, 12, rc, 'center', 800, 3);
    // what he has done
    let ry = y + 168;
    for (const [label, value] of this.facts(s)) {
      txt(label, tx, ry, 10, '#8aa0c8', 'left', 700, 2);
      txt(value, tx + 190, ry, 12, '#e4ecff', 'left', 700, 1);
      box(tx, ry + 8, w - (tx - x) - 190, 1, 'rgba(127,176,255,0.15)');
      ry += this.facts(s).length > 9 ? 25 : 28;
    }
    // his four stats along the foot
    const st = s.stats || {}, sx = tx, sy = y + h - 58;
    [['STR', st.str], ['AGI', st.agi], ['VIT', st.vit], ['INT', st.int]].forEach(([n, v], i) => {
      const cx = sx + i * 120;
      box(cx, sy, 108, 34, '#060a20'); box(cx, sy + 32, 108, 2, rd);
      txt(n, cx + 10, sy + 22, 11, '#8aa0c8', 'left', 800, 2);
      txt(String(v || 0), cx + 98, sy + 23, 15, '#ffffff', 'right', 800, 1);
      const plus = typeof aspectsNow === 'function' ? aspectsNow(s)[n.toLowerCase()] : 0;
      if (plus) txt(`+${plus}`, cx + 98 - txtWidth(String(v || 0), 15, 1) - 14, sy + 23, 11, '#c9a6ff', 'right', 800, 0);
    });
    // a gleam that crosses it now and then
    const gl = ((this.t * 0.45) % 2.6) / 1.6;
    if (gl < 1) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalAlpha = 0.07 * k; const gx = x + gl * (w + 300) - 150; for (let i = 0; i < 20; i++) box(Math.round((gx + i * 2) / 2) * 2, y, 4, h, '#ffffff'); ctx.restore(); }
    ctx.globalAlpha = 1;
    if (btn(VW / 2 - 80, y + h + 22, 160, 34, `CLOSE  [${Bind.label('status')}]`, { size: 11 })) this.close();
  },
};
