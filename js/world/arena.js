'use strict';
// Arena floors, walls and torches.

// A kennel room: lamps on the pillars of the back wall, and fire bowls on the ledges down both sides
// (stand). The room itself is painted by pixel/rooms.js.
function buildArena(W, H) {
  const torches = kennelPillars(W).filter(x => x > 40 && x < W - 40).map(x => ({ x, y: -KB.ledgeD + 2, z: KB.ledgeH + 92 }));
  for (const y of [H * 0.33, H * 0.67]) for (const x of [-40, W + 40]) torches.push({ x, y, z: KB.ledgeH + 42, base: KB.ledgeH, stand: true, r: 540 });
  return { torches };
}
