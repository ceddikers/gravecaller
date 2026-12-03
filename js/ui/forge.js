'use strict';
// The Forge, in the hub: every item, what each is made from, and what he has gathered. The hunter on the
// stage tries on whichever weapon or armour is picked (gearStyle in pixel/gear-art.js). The rules are in
// data/gear.js.

// Where a material comes from, and how many he has, for its tooltip.
const matTip = id => [[MATS[id].name, 'title'], [matHow(id)], [`You have ${matCount(G.save, id)}`, 'num']];

function drawForgePanel(x, y, w, h) {
  const s = G.save, p = G.player;
  panel(x, y, w, h, 'FORGE');
  if (!ITEMS[Hub.item]) Hub.item = Object.keys(ITEMS).find(id => canForge(s, id)) || Object.keys(ITEMS)[0];

  // every item of one kind at a time (there are too many for one list): a tab for each place it's worn
  if (!SLOTS[Hub.slot]) Hub.slot = ITEMS[Hub.item].slot;
  Object.keys(SLOTS).forEach((slot, i) => {
    const ready = Object.keys(ITEMS).some(id => ITEMS[id].slot === slot && canForge(s, id));
    if (btn(x + 30 + i * 88, y + 64, 86, 26, SLOTS[slot] + 'S', { active: Hub.slot === slot, size: 10, gap: 1 })) { Hub.slot = slot; Hub.item = Object.keys(ITEMS).find(id => ITEMS[id].slot === slot && canForge(s, id)) || Object.keys(ITEMS).find(id => ITEMS[id].slot === slot); Hub.tryOn = Hub.item; }
    if (ready && Hub.slot !== slot) diamond(x + 30 + i * 88 + 78, y + 70, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
  });
  let yy = y + 98;
  for (const slot of [Hub.slot]) {
    for (const id in ITEMS) {
      const it = ITEMS[id];
      if (it.slot !== slot) continue;
      const own = ownsItem(s, id), on = Hub.item === id, worn = s.worn[slot] === id, ready = canForge(s, id);
      if (btn(x + 30, yy, 262, 32, '', { active: on })) { Hub.item = id; Hub.tryOn = id; }
      stamp(iconArt(it.icon, !own), x + 34, yy - 2);
      txt(it.name.toUpperCase(), x + 76, yy + 21, 12, own || on ? '#ffffff' : ready ? '#ffe9a8' : '#9aa8cc', 'left', 700, 0);
      if (worn) txt('WORN', x + 282, yy + 21, 10, on ? '#ffffff' : '#8ff0c0', 'right', 800, 0);
      else if (ready) diamond(x + 276, yy + 16, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
      yy += 34;
    }
    yy += 3;
  }

  // the one picked
  const id = Hub.item, it = ITEMS[id], own = ownsItem(s, id), worn = s.worn[it.slot] === id, ready = canForge(s, id);
  const cx = x + 308, cw = w - 338, top = y + 66, ph = 368;
  rowPlate(cx, top, cw, ph, own ? 'gold' : 'blue');
  stamp(iconArt(it.icon, false), cx + 12, top + 8);
  txt(it.name.toUpperCase(), cx + 58, top + 26, 18, '#ffffff', 'left', 800, 2);
  const trying = !worn && it.slot !== 'charm' && Hub.tryOn === id;
  txt([SLOTS[it.slot], itemStat(it).toUpperCase(), worn ? 'WORN' : trying ? 'TRYING IT ON' : ''].filter(Boolean).join('   '), cx + 58, top + 43, 10, '#ffd88a', 'left', 700, 0);
  let ty = top + 66;
  ty += txtWrap(it.say(p), cx + 14, ty, cw - 28, 12, '#d7e8ff', 'left', 0, 16) * 16 + 6;
  if (it.fin) {
    txt(`4 LIGHT ATTACKS, THEN HEAVY:  ${wfinName(id)}`, cx + 14, ty, 10, it.col, 'left', 700, 1);
    ty += txtWrap(it.fin(p), cx + 14, ty + 16, cw - 28, 11, '#b8c8ea', 'left', 0, 15) * 15 + 22;
  }
  if (!own) {
    txt('MADE FROM', cx + 14, ty, 10, '#8fb4e8', 'left', 700, 2);
    ty += 4;
    const half = (cw - 24) / 2;
    Object.keys(it.cost).forEach((m, i) => {
      const have = matCount(s, m), ok = have >= it.cost[m], mx = cx + 10 + (i % 2) * half, my = ty + Math.floor(i / 2) * 34;
      stamp(iconArt(MATS[m].icon, !have), mx, my - 1);
      txt(MATS[m].name, mx + 40, my + 15, 11, ok ? '#ffffff' : '#9aa8cc', 'left', 700, 0);
      txt(`${have} / ${it.cost[m]}`, mx + 40, my + 29, 11, ok ? '#8ff0c0' : '#ff9a8a', 'left', 800, 0);
      tipFor(mx, my, half - 4, 34, () => matTip(m));
    });
  } else txt('YOU MADE THIS', cx + 14, ty, 10, '#ffd88a', 'left', 700, 2);

  const by = top + ph - 44;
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

  // everything he has: salt and what the gates leave, the keepsakes, then the parts
  const my = top + ph + 6, mh = y + h - 20 - my, per = 11, cell = (cw - 12) / per;
  rowPlate(cx, my, cw, mh);
  Object.keys(MATS).forEach((m, i) => {
    const mx = cx + 6 + i % per * cell, yt = my + 2 + Math.floor(i / per) * 42, n = matCount(s, m);
    stamp(iconArt(MATS[m].icon, !n), mx + (cell - 36) / 2, yt - 2);
    txt(String(n), mx + cell / 2, yt + 40, 10, n ? '#ffffff' : '#66749c', 'center', 800, 0);
    tipFor(mx, yt, cell, 42, () => matTip(m));
  });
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
