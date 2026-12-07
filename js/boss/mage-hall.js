'use strict';
// The Reading Hall, where the Archmage fights (docs/plan/18 section 4): a round scriptorium at the top of a tower. The
// walls are bookshelves built into the curve between stone piers, books packed on every shelf, with a tall window every
// so often letting in cold blue light. A great rune circle is inlaid in the floor in pale metal. Lit cold, by the
// windows and by braziers of blue flame on the rim.
// (The shelves coming down at the turn, and the books they throw over the floor: mage-turn.js.)

ROOM_ART.reading = {
  floor: ['#1a1b22', '#22242d', '#2b2e39', '#353946', '#414655', '#4e5466'],
  wall: ['#0a0a0e', '#14131a', '#1f1c24', '#2c2830', '#3b3540', '#4e4752'],
  amb: [0.66, 0.72, 0.92], light: [170, 200, 255], rim: '#dbe8ff', empty: true,
  flame: ['#12305a', '#4a90d0', '#d8f0ff'], shaft: '#d0e4ff', mist: '#202838',
  moss: ['#16171c', '#1d1f26', '#262a32'], cloth: ['#0c0a10', '#1a1620', '#2a2430'],
};
// book spines: leathers, dull reds, greens and browns, and a little gilt
const MH_SPINES = [['#2a1414', '#4a2020', '#6a3028'], ['#14201a', '#203a2a', '#2e5038'], ['#221a10', '#3c2c18', '#5a4224'], ['#161a2a', '#242c4a', '#34406a'], ['#241a24', '#3e2a3a', '#5a3c52']].map(packRamp);
const MH_GILT = packRamp(['#5a4420', '#9a7a3a', '#d8b870']);
const MH_INLAY = packRamp(['#3a4458', '#6a7a96', '#a8bcd8', '#d8e6ff']);

ROUND_LOOK.reading = {
  // bays of shelves between stone piers; a tall window in every fourth bay
  wall(u, z, top) {
    const BW = 92, n = Math.floor(u / BW), m = modp(u, BW) - BW / 2, am = Math.abs(m);
    // the piers
    if (am > BW / 2 - 9) return coursed(u, z, 53, 17, 18) * 0.9 + (m > 0 ? -0.06 : 0.08);
    // the frame of the bay: a plain stone lintel high up, a plinth at the foot
    if (z < 6 || z > top - 22) return coursed(u, z, 57, 12, 30) * 0.8;
    // a window: tall, round-headed, cold light
    if (n % 4 === 1) {
      const arch = top - 34 + Math.sqrt(Math.max(0, 1 - (m / 24) ** 2)) * 8;
      if (am < 26 && z > 22 && z < arch) { if (am > 23 || z > arch - 2 || z < 24) return 0.66; const bar = am < 1 || (z - 22) % 30 < 1; return bar ? 0.2 : 0.86 - (z - 22) / (arch - 22) * 0.2 + (hash2(u >> 1, z >> 2, 8) > 0.9 ? -0.1 : 0); }
      return coursed(u, z, 61, 14, 26) * 0.75;
    }
    // shelves: a board every 21, the books on it standing or leaning, a gap here and there
    const row = Math.floor((z - 6) / 21), fz = z - 6 - row * 21;
    if (fz < 3) return fz === 2 ? 0.62 : fz === 1 ? 0.48 : 0.18;
    if (am > BW / 2 - 12) return am > BW / 2 - 10 ? 0.12 : 0.34;
    // which book: widths of 3 to 6, walked along the shelf from its left end
    const x = m + BW / 2 - 12;
    let k = 0, at = 0, w = 0;
    for (; k < 40; k++) { w = 3 + Math.floor(hash2(n * 41 + row, k, 5) * 4); if (at + w > x) break; at += w; }
    const seed = n * 977 + row * 31 + k, h = 11 + Math.floor(hash2(seed, 2, 7) * 7), fx = x - at;
    if (hash2(seed, 3, 9) < 0.08 || fz - 3 >= h) return 0.04 + (fz > 15 ? 0.02 : 0);
    // the spine: rounded, banded, with a gilt mark near the top on some
    const R = MH_SPINES[Math.floor(hash2(seed, 4, 3) * MH_SPINES.length)], edge = fx === 0 || fx === w - 1;
    if (!edge && hash2(seed, 6, 2) > 0.55 && (fz - 3 === h - 3 || fz - 3 === 3)) return [MH_GILT[fx === 1 ? 2 : 1]];
    return [R[edge ? 0 : fx === 1 ? 2 : 1]];
  },
  // big dressed flags, and set into them a great circle of pale metal: two rings with runes between, a ring of
  // marks inside, and a star at the middle where he reads
  floor({ gx, gy, d, px, py }) {
    const an = Math.atan2(gy, gx), S = 66, i = Math.floor((gx + 4000) / S), j = Math.floor((gy + 4000) / (S * 0.8)), fx = modp(gx + 4000, S), fy = modp(gy + 4000, S * 0.8);
    const ring = (r, w) => Math.abs(d - r) < w;
    if (ring(372, 2.2) || ring(332, 1.6)) return [MH_INLAY[ring(372, 1) || ring(332, 0.6) ? 3 : 2]];
    // runes between the rings: short strokes at their own angles, one per 6 degrees
    if (d > 338 && d < 366) {
      const k = Math.floor((an + Math.PI) / TAU * 60), a0 = (k + 0.5) / 60 * TAU - Math.PI, s = hash2(k, 4, 11), da = (an - a0) * d, dr = d - 352;
      const hit = s < 0.33 ? Math.abs(da) < 1.3 && Math.abs(dr) < 9 : s < 0.66 ? (Math.abs(dr - da * 0.8) < 1.2 && Math.abs(da) < 6) || (Math.abs(dr) < 1.2 && Math.abs(da) < 5) : Math.abs(Math.hypot(da, dr) - 5) < 1.1;
      if (hit) return [MH_INLAY[2]];
    }
    if (ring(150, 1.5)) return [MH_INLAY[2]];
    if (d < 150 && d > 140 && modp(an * 150 / 6, TAU) < 0.6) return [MH_INLAY[1]];
    // the star: six lines through the middle ring
    if (d < 140) { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI + 0.3, c = Math.cos(a), s = Math.sin(a); for (const off of [-70, 70]) if (Math.abs(gx * s - gy * c - off) < 1.3 && Math.abs(gx * c + gy * s) < 122) return [MH_INLAY[1]]; } }
    if (fx < 1.6 || fy < 1.6) return 0.05;
    let v = 0.38 + (hash2(i, j, 23) - 0.5) * 0.18 + (hash2(px >> 1, py >> 1, 9) - 0.5) * 0.06;
    if (fx < 3.5 || fy < 3.5) v += 0.08; else if (fx > S - 3 || fy > S * 0.8 - 3) v -= 0.07;
    // cold light in long bands from the windows
    v += Math.max(0, Math.sin(gx * 0.005 + gy * 0.004 + 1.2)) * 0.05;
    // a scatter of loose pages
    if (hash2(px >> 3, py >> 2, 41) > 0.994 && d > 160) v += 0.3;
    return v;
  },
  kinds: [['crack', 16], ['rubble', 8]],
};

const MgHall = {
  room: null,
  plant(room) {
    this.room = room; this.books = [];
    room.cages = []; room.torches = [];
    // braziers of blue flame round the rim, and the windows' light high on the wall
    for (const a of [-2.5, -1.75, -0.95, 0.95, 1.75, 2.5]) room.torches.push(pitTorch(PIT_BACK + a, true));
  },
};
