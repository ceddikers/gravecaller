'use strict';
// The Forge, in the hub: every item, what each is made from, and what he has gathered. The hunter on the
// stage tries on whichever weapon or armour is picked (gearStyle in pixel/gear-art.js). The rules are in
// data/gear.js.

// Where a material comes from, and how many he has, for its tooltip.
const matTip = id => [[MATS[id].name, 'title'], [matHow(id)], [`You have ${matCount(G.save, id)}`, 'num']];

function drawForgePanel(x, y, w, h) {
  const s = G.save, p = G.player;
  panel(x, y, w, h, 'FORGE');
  // only items he may know of: none from a gate or boss he hasn't reached (the user, 2026-12-05)
  const known = Object.keys(ITEMS).filter(id => itemKnown(s, id));
  // nothing he could know of yet (a fresh save): say so, instead of reading an item that isn't there
  if (!known.length) {
    Hub.item = null; Hub.tryOn = null;
    txt('NOTHING TO FORGE YET', x + w / 2, y + h / 2 - 8, 14, '#ffffff', 'center', 800, 1);
    txt('Bring materials back from a gate.', x + w / 2, y + h / 2 + 16, 11, '#9aa8cc', 'center', 600, 0);
    return;
  }
  if (!ITEMS[Hub.item] || !known.includes(Hub.item)) { Hub.item = known.find(id => canForge(s, id)) || known[0]; Hub.tryOn = Hub.item; }

  // every item of one kind at a time (there are too many for one list): a tab for each place it's worn
  if (!SLOTS[Hub.slot]) Hub.slot = ITEMS[Hub.item].slot;
  const TABS = { weapon: ['WEAPONS', 92], armour: ['ARMOUR', 82], charm: ['CHARMS', 82] };
  let tx = x + 30;
  Object.keys(SLOTS).forEach(slot => {
    const ready = known.some(id => ITEMS[id].slot === slot && canForge(s, id)), [label, tw] = TABS[slot] || [SLOTS[slot], 86];
    if (btn(tx, y + 64, tw - 3, 28, label, { active: Hub.slot === slot, size: 10, gap: 1 }) && known.some(id => ITEMS[id].slot === slot)) { Hub.slot = slot; Hub.item = known.find(id => ITEMS[id].slot === slot && canForge(s, id)) || known.find(id => ITEMS[id].slot === slot); Hub.tryOn = Hub.item; }
    if (ready && Hub.slot !== slot) diamond(tx + tw - 11, y + 69, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
    tx += tw;
  });
  // each item a row, its icon inside it
  let yy = y + 102;
  for (const id of known) {
    const it = ITEMS[id];
    if (it.slot !== Hub.slot) continue;
    const own = ownsItem(s, id), on = Hub.item === id, worn = s.worn[it.slot] === id, ready = canForge(s, id);
    if (btn(x + 30, yy, 262, 40, '', { active: on })) { Hub.item = id; Hub.tryOn = id; }
    stamp(iconArt(it.icon, !own), x + 38, yy + 2);
    txt(it.name.toUpperCase(), x + 82, yy + 25, 12, own || on ? '#ffffff' : ready ? '#ffe9a8' : '#9aa8cc', 'left', 700, 0);
    if (worn) txt('WORN', x + 280, yy + 25, 10, on ? '#ffffff' : '#8ff0c0', 'right', 800, 0);
    else if (ready) diamond(x + 276, yy + 20, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
    yy += 44;
  }

  // the one picked
  const id = Hub.item, it = ITEMS[id], own = ownsItem(s, id), worn = s.worn[it.slot] === id, ready = canForge(s, id);
  const cx = x + 308, cw = w - 338, top = y + 64, ph = h - 64 - 28;
  rowPlate(cx, top, cw, ph, own ? 'gold' : 'blue');
  stamp(iconArt(it.icon, false), cx + 12, top + 8);
  txt(it.name.toUpperCase(), cx + 58, top + 26, 18, '#ffffff', 'left', 800, 2);
  const trying = !worn && it.slot !== 'charm' && Hub.tryOn === id;
  // (WORN / TRYING IT ON goes on the same line when it fits, else on its own line under it: it ran off the window)
  const stat = [SLOTS[it.slot], itemStat(it).toUpperCase()].filter(Boolean).join('   '), tag = worn ? 'WORN' : trying ? 'TRYING IT ON' : '';
  const oneLine = !tag || txtWidth(stat + '   ' + tag, 10) <= cw - 72;
  txt(oneLine ? [stat, tag].filter(Boolean).join('   ') : stat, cx + 58, top + 43, 10, '#ffd88a', 'left', 700, 0);
  if (!oneLine) txt(tag, cx + 58, top + 57, 10, '#8ff0c0', 'left', 700, 0);
  let ty = top + (oneLine ? 66 : 76);
  ty += txtWrap(it.say(p), cx + 14, ty, cw - 28, 12, '#d7e8ff', 'left', 0, 16) * 16 + 6;
  if (it.fin) {
    const fin = `4 LIGHT ATTACKS, THEN HEAVY:  ${wfinName(id)}`;
    if (txtWidth(fin, 10, 1) <= cw - 28) txt(fin, cx + 14, ty, 10, it.col, 'left', 700, 1);
    else { txt('4 LIGHT ATTACKS, THEN HEAVY:', cx + 14, ty, 10, it.col, 'left', 700, 1); ty += 14; txt(wfinName(id), cx + 14, ty, 10, it.col, 'left', 700, 1); }
    ty += txtWrap(it.fin(p), cx + 14, ty + 16, cw - 28, 11, '#b8c8ea', 'left', 0, 15) * 15 + 22;
  }
  if (!own) {
    txt('MADE FROM', cx + 14, ty + 4, 10, '#8fb4e8', 'left', 700, 2);
    ty += 12;
    const half = (cw - 24) / 2;
    Object.keys(it.cost).forEach((m, i) => {
      const have = matCount(s, m), ok = have >= it.cost[m], mx = cx + 10 + (i % 2) * half, my = ty + Math.floor(i / 2) * 42;
      stamp(iconArt(MATS[m].icon, !have), mx, my - 1);
      txt(MATS[m].name, mx + 40, my + 15, 11, ok ? '#ffffff' : '#9aa8cc', 'left', 700, 0);
      txt(`${have} / ${it.cost[m]}`, mx + 40, my + 29, 11, ok ? '#8ff0c0' : '#ff9a8a', 'left', 800, 0);
      tipFor(mx, my, half - 4, 34, () => matTip(m));
    });
  } else txt('YOU MADE THIS', cx + 14, ty, 10, '#ffd88a', 'left', 700, 2);

  const by = top + ph - 44;
  // what he has on in that place now, to weigh against it
  const cur = s.worn[it.slot];
  if (cur && cur !== id && ITEMS[cur]) {
    rowPlate(cx + 14, by - 74, cw - 28, 60, 'violet');
    txt('WEARING NOW', cx + 26, by - 54, 10, '#b49cff', 'left', 700, 2);
    stamp(iconArt(ITEMS[cur].icon, false), cx + 22, by - 52);
    txt(ITEMS[cur].name.toUpperCase(), cx + 66, by - 30, 12, '#ffffff', 'left', 700, 1);
    txt(itemStat(ITEMS[cur]).toUpperCase(), cx + cw - 26, by - 30, 10, '#ffd88a', 'right', 700, 0);
  }
  if (!own) {
    if (btn(cx + 14, by, cw - 28, 34, ready ? 'FORGE' : 'NOT ENOUGH MATERIALS', { size: ready ? 15 : 12, gap: ready ? 4 : 1, disabled: !ready }) && forgeItem(s, id)) {
      p.resetGear(); p.recalc(); p.hp = p.maxHp;
      writeSave(); Sfx.play('forge');
      FX.burst(p.x, p.y, 30, it.col, { z: 40, speed: 420, up: 300, grav: 800, life: 0.7 });
    }
  } else if (btn(cx + 14, by, cw - 28, 34, worn ? 'TAKE OFF' : 'WEAR', { size: 15 }) && wearItem(s, id)) {
    Hub.tryOn = null;   // so that taking it off shows
    p.resetGear(); p.recalc(); p.hp = p.maxHp;
    writeSave(); Sfx.play('wear');
  }
}

// What the gate left, beside its results.
function drawSpoils(list, x, y, w) {
  if (!list || !list.length) return;
  const ready = anyForge(G.save), h = 82 + list.length * 44 + (ready ? 34 : 0);
  panel(x, y, w, h, 'SPOILS');
  list.forEach(([id, n], i) => {
    const yy = y + 70 + i * 44;
    rowPlate(x + 20, yy, w - 40, 40, id === 'salt' ? 'blue' : 'gold');
    stamp(iconArt(MATS[id].icon), x + 28, yy + 2);
    txt(MATS[id].name, x + 72, yy + 25, 12, '#ffffff', 'left', 700, 0);
    txt('+' + n, x + w - 30, yy + 25, 13, '#ffe08a', 'right', 800, 0);
    tipFor(x + 20, yy, w - 40, 40, () => matTip(id));
  });
  if (ready) { diamond(x + 34, y + h - 30, 3, '#ffd75a'); txt('READY TO FORGE', x + 50, y + h - 25, 12, '#ffe9a8', 'left', 700, 1); }
}
