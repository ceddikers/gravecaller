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

  // every item, by where it's worn
  let yy = y + 72;
  for (const slot in SLOTS) {
    txt(SLOTS[slot], x + 32, yy + 12, 11, '#8fb4e8', 'left', 700, 2);
    yy += 18;
    for (const id in ITEMS) {
      const it = ITEMS[id];
      if (it.slot !== slot) continue;
      const own = ownsItem(s, id), on = Hub.item === id, worn = s.worn[slot] === id, ready = canForge(s, id);
      if (btn(x + 30, yy, 262, 40, '', { active: on })) { Hub.item = id; Hub.tryOn = id; }
      stamp(iconArt(it.icon, !own), x + 36, yy + 2);
      txt(it.name.toUpperCase(), x + 80, yy + 25, 12, own || on ? '#ffffff' : ready ? '#ffe9a8' : '#9aa8cc', 'left', 700, 0);
      if (worn) txt('WORN', x + 282, yy + 25, 10, on ? '#ffffff' : '#8ff0c0', 'right', 800, 0);
      else if (ready) diamond(x + 276, yy + 20, 3, Math.floor(G.time * 2) % 2 ? '#fff0b0' : '#ffd75a');
      yy += 42;
    }
    yy += 6;
  }

  // the one picked
  const id = Hub.item, it = ITEMS[id], own = ownsItem(s, id), worn = s.worn[it.slot] === id, ready = canForge(s, id);
  const cx = x + 308, cw = w - 338, top = y + 72, ph = 386;
  rowPlate(cx, top, cw, ph, own ? 'gold' : 'blue');
  stamp(iconArt(it.icon, false), cx + 14, top + 12);
  txt(it.name.toUpperCase(), cx + 62, top + 30, 19, '#ffffff', 'left', 800, 2);
  const trying = !worn && it.slot !== 'charm' && Hub.tryOn === id;
  txt([SLOTS[it.slot], itemStat(it).toUpperCase(), worn ? 'WORN' : trying ? 'TRYING IT ON' : ''].filter(Boolean).join('   '), cx + 62, top + 49, 11, '#ffd88a', 'left', 700, 0);
  let ty = top + 78;
  ty += txtWrap(it.say(p), cx + 16, ty, cw - 32, 13, '#d7e8ff') * 18 + 10;
  if (!own) {
    txt('MADE FROM', cx + 16, ty, 11, '#8fb4e8', 'left', 700, 2);
    ty += 8;
    for (const m in it.cost) {
      const have = matCount(s, m), ok = have >= it.cost[m];
      stamp(iconArt(MATS[m].icon, !have), cx + 14, ty);
      txt(MATS[m].name, cx + 60, ty + 23, 13, ok ? '#ffffff' : '#9aa8cc', 'left', 700, 0);
      txt(`${have} / ${it.cost[m]}`, cx + cw - 18, ty + 23, 13, ok ? '#8ff0c0' : '#ff9a8a', 'right', 800, 0);
      tipFor(cx + 10, ty, cw - 20, 36, () => matTip(m));
      ty += 36;
    }
  } else txt('YOU MADE THIS', cx + 16, ty, 11, '#ffd88a', 'left', 700, 2);

  const by = top + ph - 48;
  if (!own) {
    if (btn(cx + 16, by, cw - 32, 38, ready ? 'FORGE' : 'NOT ENOUGH MATERIALS', { size: ready ? 16 : 12, gap: ready ? 4 : 1, disabled: !ready }) && forgeItem(s, id)) {
      p.resetGear(); p.recalc(); p.hp = p.maxHp;
      writeSave(); Sfx.play('forge');
      FX.burst(p.x, p.y, 30, it.col, { z: 40, speed: 420, up: 300, grav: 800, life: 0.7 });
    }
  } else if (btn(cx + 16, by, cw - 32, 38, worn ? 'TAKE OFF' : 'WEAR', { size: 16 }) && wearItem(s, id)) {
    Hub.tryOn = null;   // so that taking it off shows
    p.resetGear(); p.recalc(); p.hp = p.maxHp;
    writeSave(); Sfx.play('wear');
  }

  // everything he has
  const my = top + ph + 8, mh = y + h - 24 - my;
  rowPlate(cx, my, cw, mh);
  Object.keys(MATS).forEach((m, i) => {
    const mx = cx + 10 + i % 7 * 55, yt = my + 4 + Math.floor(i / 7) * 47, n = matCount(s, m);
    stamp(iconArt(MATS[m].icon, !n), mx + 4, yt);
    txt(String(n), mx + 22, yt + 46, 10, n ? '#ffffff' : '#66749c', 'center', 800, 0);
    tipFor(mx, yt, 54, 46, () => matTip(m));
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
