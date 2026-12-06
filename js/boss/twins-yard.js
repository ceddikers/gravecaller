'use strict';
// The Gallows Yard, where Hale and Hollow fight: a round yard of pale flagstones before dawn, walled in by coursed
// stone with barred cell doors in it, the iron rings the rope runs through, and the block in the middle. The colours
// are the ones the brothers were drawn against (tools/twins/stage.js): dark bodies on a light floor.
// And the gate's own floors on the way there: the same pale stone, colder, the cells all along the walls.

ROOM_ART.yard = {
  floor: ['#3a3733', '#47433e', '#544f49', '#615c55', '#6f6962', '#7e7870'],
  wall: ['#1a1816', '#2a2724', '#3e3a36', '#56514b', '#716a62', '#8e867c'],
  amb: [0.78, 0.8, 0.9], light: [255, 206, 150], rim: '#f2dcc0', empty: true,
  flame: ['#8a4a1a', '#f0b060', '#fff2d0'], shaft: '#e8e0d4', mist: '#3a3c48',
  moss: ['#2a2824', '#36332e', '#433f39'], cloth: ['#0c0a08', '#1e1a14', '#383024'],
};
// the cell blocks on the way in: the same stone in a colder, darker light
ROOM_ART.gallows = {
  floor: ['#24231f', '#33312c', '#433f39', '#524e47', '#625d55', '#757068'],
  wall: ['#141311', '#211f1c', '#33302c', '#48443f', '#615c55', '#7e786f'],
  amb: [0.58, 0.6, 0.72], light: [255, 200, 140], rim: '#e8cca8', empty: true,
  flame: ['#8a4a1a', '#f0b060', '#fff2d0'], shaft: '#d8d4cc', mist: '#33343e',
  moss: ['#2a2824', '#36332e', '#433f39'], cloth: ['#0c0a08', '#1e1a14', '#383024'],
};

ROUND_LOOK.yard = {
  // coursed stone, with a barred cell door every so often, black inside
  wall(u, z, top) {
    const W = 230, n = Math.floor(u / W), m = modp(u, W) - W / 2, am = Math.abs(m), dw = 24, dh = 74;
    if (am < dw + 4 && z < dh + 6) {
      if (am >= dw || z >= dh) return am >= dw + 2 || z >= dh + 4 ? 0.62 : 0.2;   // the dressed stone round the door, and its shadow
      if (modp(m + 3, 10) < 2 && z > 4) return 0.5 + (modp(m + 3, 10) < 1 ? 0.12 : 0);   // the bars
      if (z > 30 && z < 34) return 0.44;                                          // the cross bar
      return 0.02 + hash2(m >> 2, z >> 2, n) * 0.04;
    }
    return coursed(u, z, 53, 15, 36);
  },
  // flagstones in rows, each its own size and tone, with dark joints and a lit edge; a ring worn round the block
  floor({ d, sx, sy, px, py }) {
    const X = Math.floor(sx * ART_S), Y = Math.floor(sy * ART_S) + 4000, rowH = 22, r = Math.floor(Y / rowH), yo = Y - r * rowH, shift = hash2(r, 3) * 40;
    // (each 86 pixels of a row is two stones, split at a point of its own)
    const XX = X + 8000 + Math.round(shift), cell = Math.floor(XX / 86), cx = XX - cell * 86, cut = 30 + Math.floor(hash2(r, cell, 5) * 26);
    const [k, xo, sw] = cx < cut ? [cell * 2, cx, cut] : [cell * 2 + 1, cx - cut, 86 - cut];
    let v = 0.42 + (hash2(r, k, 7) - 0.5) * 0.26 + (hash2(px >> 1, py >> 1, 9) - 0.5) * 0.08 + (hash2(px >> 3, py >> 2, 11) > 0.9 ? -0.12 : 0);
    if (yo === 0 || xo === 0) v = 0.07; else if (yo === 1 || xo === 1) v += 0.14; else if (yo === rowH - 1 || xo === sw - 1) v -= 0.1;
    const w = Math.abs(d - 210);
    if (w < 26) v -= (1 - w / 26) * 0.12;
    return v;
  },
  kinds: [['crack', 26], ['rubble', 16], ['blood', 8], ['bone', 12]],
};

const TwYard = {
  // the yard set up as the brothers' arena: its lamps, no cages, the block in the middle
  plant(room) {
    setupPit(room);
    room.cages = [];
    room.things.push(Object.assign(TW_BLOCK, { x: PIT.cx, y: PIT.cy, update() {} }));
  },
};
