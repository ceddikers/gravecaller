'use strict';
// His chest, at home against the back wall (world/home.js): everything he has gathered, in one place. The Forge shows
// only what each item takes (X / Y); the whole hoard is here (the user's ask, after v0.33.0). Hover or pick one to see
// where it comes from and what it goes into.

// (plan 21 build 8c: grouped by gate, each with its count; a gate with nothing he knows of isn't shown)
const matGate = id => { const M = MATS[id], b = M.boss || (M.part && M.part[0]); return M.gate || Object.keys(GATES).find(g => GATES[g].boss === b) || 'exam'; };
const chestGroups = () => [['GRAVE SALT', id => id === 'salt'], ...Object.keys(GATES).map(g => [GATES[g].name.toUpperCase(), id => id !== 'salt' && matGate(id) === g]), ['EXAMS', id => id !== 'salt' && matGate(id) === 'exam']];

// Spare materials can be traded for salt (v0.46.0): only what no item he hasn't made yet still needs.
// (Every unmade item counts, known or not, so a trade never costs him a later recipe.)
const TRADE = { basic: 4, keepsake: 60, part: 25 };
const tradeWorth = id => { const M = MATS[id]; return id === 'salt' ? 0 : M.boss ? TRADE.keepsake : M.part ? TRADE.part : TRADE.basic; };
const spareOf = (s, id) => Math.max(0, matCount(s, id) - Object.keys(ITEMS).reduce((k, it) => k + (!ownsItem(s, it) && ITEMS[it].cost[id] || 0), 0));
function tradeMat(s, id, n = 1) {
  n = Math.min(n, spareOf(s, id));
  if (!tradeWorth(id) || n <= 0) return 0;
  s.mats[id] -= n; addMat(s, 'salt', n * tradeWorth(id));
  return n * tradeWorth(id);
}

const Chest = {
  on: false, sel: 'salt',
  open() { this.on = true; if (!this.sel || !matKnown(G.save, this.sel)) this.sel = 'salt'; Sfx.play('ui'); },
  close() { this.on = false; },

  // every material, in the order drawn
  // only what he may know of: no future gate's or boss's materials (the user, 2026-12-05)
  ids(f) { return Object.keys(MATS).filter(id => f(id) && matKnown(G.save, id)); },
  order() { return chestGroups().flatMap(([, f]) => this.ids(f)); },
  // what it goes into: each item that takes some, and how many
  uses(id) { return Object.keys(ITEMS).filter(k => ITEMS[k].cost && ITEMS[k].cost[id] && itemKnown(G.save, k)).map(k => [k, ITEMS[k].cost[id]]); },

  update() {
    if (Bind.menu('back') || Bind.pressed('command')) { Bind.eatMenu('back'); Bind.eat('command'); this.close(); Sfx.play('ui', 0.5); return; }
    const L = this.order(), i = Math.max(0, L.indexOf(this.sel)), per = CHEST.per;
    let j = i;
    if (Bind.menu('right', true)) j = Math.min(L.length - 1, i + 1);
    if (Bind.menu('left', true)) j = Math.max(0, i - 1);
    if (Bind.menu('down', true)) j = Math.min(L.length - 1, i + 4);
    if (Bind.menu('up', true)) j = Math.max(0, i - 4);
    if (j !== i) { this.sel = L[j]; Sfx.play('ui', 0.3); }
  },

  draw() {
    const s = G.save, m = Input.mouse, { x, y, w, h, cell, per } = CHEST;
    box(0, 0, VW, VH, 'rgba(2,3,12,0.6)');
    panel(x, y, w, h, 'YOUR CHEST');
    // the grid: a heading for each gate, two gates to a row
    const G2 = chestGroups().map(([title, f]) => [title, this.ids(f)]).filter(([, ids]) => ids.length), colW = Math.floor(per / 2) * cell + 6;
    G2.forEach(([title, ids], gi) => {
      const gx = x + 34 + (gi % 2) * colW, gy = y + 66 + Math.floor(gi / 2) * (CHEST.tall + 22), have = ids.reduce((k, id) => k + (matCount(s, id) > 0), 0);
      txt(title, gx, gy + 10, 10, '#8fb4e8', 'left', 700, 2);
      txt(`${have} / ${ids.length}`, gx + colW - 14, gy + 10, 10, '#66749c', 'right', 700, 1);
      ids.forEach((id, k) => {
        const cx = gx + k * cell, cy = gy + 16, n = matCount(s, id), on = this.sel === id;
        rowPlate(cx, cy, cell - 6, CHEST.tall - 6, on ? 'gold' : n ? 'blue' : undefined);
        stamp(iconArt(MATS[id].icon, !n), cx + (cell - 6 - 36) / 2, cy + 2);
        txt(String(n), cx + (cell - 6) / 2, cy + CHEST.tall - 12, 10, n ? '#ffffff' : '#56648c', 'center', 800, 0);
        if (m.x >= cx && m.x < cx + cell - 6 && m.y >= cy && m.y < cy + CHEST.tall - 6) { if (this.sel !== id) this.sel = id; }
      });
    });

    // the one picked
    const id = this.sel, M = MATS[id], n = matCount(s, id), dx = x + 34 + per * cell + 14, dw = x + w - 30 - dx;
    rowPlate(dx, y + 74, dw, h - 150, n ? 'blue' : undefined);
    stamp(iconArt(M.icon, !n), dx + 14, y + 86);
    txt(M.name.toUpperCase(), dx + 60, y + 106, 14, '#ffffff', 'left', 700, 2);
    txt(`YOU HAVE ${n}`, dx + 60, y + 122, 10, n ? '#8ff0c0' : '#8a98bc', 'left', 800, 1);
    let ty = y + 150;
    ty += txtWrap(matHow(id), dx + 16, ty, dw - 32, 12, '#d7e8ff', 'left', 0, 16) * 16 + 14;
    const spare = spareOf(s, id), worth = tradeWorth(id), U = this.uses(id), room = Math.floor((y + h - (worth ? 130 : 76) - ty - 10) / 36);
    txt(U.length > room ? `GOES INTO ${U.length} ITEMS AT THE FORGE` : U.length ? 'GOES INTO' : 'NOTHING IS MADE FROM IT YET', dx + 16, ty, 10, '#8fb4e8', 'left', 700, 2);
    ty += 10;
    if (U.length <= room) U.forEach(([k, need]) => {
      const it = ITEMS[k], made = ownsItem(s, k);
      stamp(iconArt(it.icon, made), dx + 12, ty - 2);
      txt(it.name, dx + 54, ty + 16, 11, made ? '#8a98bc' : '#ffffff', 'left', 700, 0);
      txt(made ? 'MADE' : `${Math.min(n, need)} / ${need}`, dx + dw - 16, ty + 16, 11, made ? '#8a98bc' : n >= need ? '#8ff0c0' : '#ff9a8a', 'right', 800, 0);
      ty += 36;
    });

    // trading what's spare
    if (worth) {
      const by = y + h - 122;
      txt(spare ? `SPARE: ${spare}  (NO RECIPE NEEDS THEM)` : 'NONE SPARE: THE FORGE STILL NEEDS THEM', dx + 16, by, 10, spare ? '#8ff0c0' : '#8a98bc', 'left', 700, 1);
      if (spare && btn(dx + 16, by + 10, dw - 32, 30, `TRADE 1 FOR ${worth} GRAVE SALT`, { size: 11 })) { tradeMat(s, id); Sfx.play('forge', 0.4); writeSave(); }
    }
    txt(`[${Bind.label('command')}] / ESC  CLOSE`, x + 34, y + h - 30, 10, '#8fb4e8', 'left', 700, 2);
    if (btn(x + w - 170, y + h - 56, 140, 34, 'CLOSE', { size: 12 })) { this.close(); Sfx.play('ui', 0.5); }
  },
};
// where it sits on the screen: a cell for each material, eleven to a row
const CHEST = { x: 130, y: 70, w: 1020, h: 580, cell: 52, tall: 62, per: 11 };
