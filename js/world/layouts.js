'use strict';
// Layouts: what stands on a room's floor, where the floor has fallen in, and how to get round it.
//
// A block is a rectangle (x, y, w, h) or a circle (x, y, r), in ground units. Nobody can stand in one,
// but a leap or Shade Step goes over. They are all low, so nothing hides behind them and no warning
// is covered. The middle of the near edge (where he comes in) and of the far edge (the way out) is
// always clear, and every gap is wide enough for the biggest shadow. They are drawn by pixel/rooms.js.

const pitAt = (x, y, w, h) => ({ k: 'pit', x, y, w, h });       // the floor has fallen in
const penAt = (x, y, w, h) => ({ k: 'pen', x, y, w, h });       // what is left of a pen's wall
const stubAt = (x, y) => ({ k: 'stub', x: x - 30, y: y - 30, w: 60, h: 60 });   // a broken column
const bonesAt = (x, y, r) => ({ k: 'bones', x, y, r });
const fireAt = (x, y) => ({ k: 'fire', x, y, r: 20 });          // a fire bowl
const campAt = (x, y) => ({ k: 'camp', x, y, r: 44 });          // a campfire

// rune: the circle cut into the middle. path: worn stone up to the gate. zones: where each wave comes
// from ([x0, y0, x1, y1]); anywhere, if it isn't said. planks: wooden bridges. litter: what lies about
// (in the kennel). spots: three open places, for gatestones and seals (world/goals.js).
// plates: iron floors that spikes come out of, [x, y, w, h, which set].
const LAYOUTS = {
  // open floor: where he learns
  yard: { W: 1400, H: 1300, rune: true, path: true, blocks: [], spots: [[300, 500], [1100, 500], [700, 330]] },

  // an old hall: the columns are down, and their stumps break up every charge
  columns: {
    W: 1600, H: 1400, path: true, spots: [[420, 800], [1180, 800], [800, 330]],
    blocks: [stubAt(420, 330), stubAt(1180, 330), stubAt(230, 700), stubAt(1370, 700), stubAt(620, 620), stubAt(980, 620), stubAt(460, 1040), stubAt(1140, 1040), fireAt(620, 850), fireAt(980, 850)],
  },

  // four pens, each with one way in, either side of an aisle
  pens: {
    W: 1700, H: 1400, path: true, spots: [[220, 700], [1480, 700], [850, 330]],
    blocks: [
      ...[448, 908].flatMap(y => [penAt(0, y, 490, 46), penAt(1210, y, 490, 46)]),
      ...[444, 1210].flatMap(x => [penAt(x, 494, 46, 112), penAt(x, 796, 46, 112)]),
      fireAt(660, 470), fireAt(1040, 470), fireAt(660, 930), fireAt(1040, 930),
    ],
    litter: [['straw', 44], ['bone', 24], ['skull', 8], ['blood', 8], ['puddle', 3], ['moss', 34], ['crack', 22], ['rubble', 24], ['tuft', 40]],
  },

  // a long run, only ever half as wide as it looks. They come at him from further up it
  run: {
    W: 900, H: 2300, spots: [[450, 1340], [450, 810], [450, 300]],
    blocks: [penAt(0, 1580, 500, 50), penAt(400, 1060, 500, 50), penAt(0, 540, 500, 50), fireAt(760, 1605), fireAt(140, 1085), fireAt(760, 565)],
    zones: [[80, 1150, 820, 1520], [80, 160, 820, 1000]],
    litter: [['straw', 22], ['bone', 22], ['skull', 6], ['blood', 8], ['puddle', 8], ['moss', 44], ['crack', 30], ['rubble', 26], ['tuft', 70]],
  },

  // the middle has gone: everything happens round the edge of it
  broken: {
    W: 1700, H: 1500, spots: [[280, 750], [1420, 750], [850, 280]],
    blocks: [pitAt(560, 560, 580, 360), pitAt(660, 490, 380, 500), fireAt(430, 440), fireAt(1270, 440), fireAt(430, 1040), fireAt(1270, 1040)],
    litter: [['puddle', 5], ['moss', 40], ['crack', 64], ['blood', 6], ['rubble', 46], ['bone', 12], ['skull', 4], ['tuft', 50]],
  },

  // split from wall to wall, with two plank bridges over
  bridges: {
    W: 1600, H: 1600, spots: [[300, 380], [1300, 380], [800, 340]],
    blocks: [pitAt(0, 690, 350, 250), pitAt(560, 690, 480, 250), pitAt(1250, 690, 350, 250), fireAt(800, 560), fireAt(800, 1070), fireAt(240, 1070), fireAt(1360, 1070)],
    planks: [[350, 690, 210, 250], [1040, 690, 210, 250]],
    litter: [['puddle', 5], ['moss', 40], ['crack', 46], ['straw', 8], ['rubble', 34], ['bone', 12], ['skull', 4], ['tuft', 56]],
  },

  // a cross: all four corners have gone
  cross: {
    W: 1800, H: 1700, rune: true, spots: [[260, 850], [1540, 850], [900, 350]],
    blocks: [pitAt(0, 0, 520, 470), pitAt(1280, 0, 520, 470), pitAt(0, 1230, 520, 470), pitAt(1280, 1230, 520, 470), fireAt(630, 580), fireAt(1170, 580), fireAt(630, 1120), fireAt(1170, 1120)],
    litter: [['puddle', 4], ['moss', 36], ['crack', 60], ['blood', 6], ['rubble', 40], ['bone', 12], ['skull', 4], ['tuft', 46]],
  },

  // where they sleep, and what they have eaten. The smallest room there is
  den: {
    W: 1260, H: 1140, spots: [[165, 555], [1095, 555], [630, 270]],
    blocks: [bonesAt(330, 350, 62), bonesAt(930, 350, 62), bonesAt(250, 760, 54), bonesAt(1010, 760, 54), bonesAt(630, 560, 50)],
    litter: [['straw', 60], ['bone', 80], ['skull', 22], ['blood', 22], ['claw', 12], ['crack', 16], ['rubble', 12]],
  },

  // ---- for one goal only

  // the burning road: long, and never straight
  burn: {
    W: 900, H: 4700,
    blocks: [
      penAt(0, 4080, 560, 50), penAt(340, 3700, 560, 50), pitAt(230, 3180, 440, 190), penAt(0, 2780, 560, 50), pitAt(340, 2300, 560, 170),
      penAt(0, 1930, 560, 50), penAt(340, 1560, 560, 50), pitAt(0, 1060, 380, 190), pitAt(560, 1060, 340, 190), penAt(230, 660, 440, 50),
      fireAt(760, 4105), fireAt(140, 3725), fireAt(760, 2805), fireAt(160, 2385), fireAt(760, 1955),
    ],
    litter: [['straw', 12], ['bone', 30], ['skull', 10], ['blood', 8], ['moss', 30], ['crack', 80], ['rubble', 60], ['tuft', 30]],
  },

  // iron floors: a square of nine, in two sets
  teeth: {
    W: 1500, H: 1400, blocks: [],
    plates: [0, 1, 2].flatMap(j => [0, 1, 2].map(i => [235 + i * 420, 250 + j * 310, 190, 190, (i + j) % 2])),
    litter: [['blood', 22], ['bone', 22], ['skull', 10], ['crack', 30], ['moss', 24], ['rubble', 16]],
  },
  // four strips from side to side, one after another
  rows: {
    W: 1400, H: 1400, blocks: [],
    plates: [0, 1, 2, 3].map(i => [150, 250 + i * 235, 1100, 120, 3 - i]),
    litter: [['blood', 22], ['bone', 22], ['skull', 10], ['crack', 30], ['moss', 24], ['rubble', 16]],
  },

  // somewhere to stop
  hearth: {
    W: 1000, H: 900, path: false, blocks: [campAt(500, 575)],
    litter: [['straw', 30], ['moss', 50], ['puddle', 3], ['tuft', 90], ['rubble', 14], ['bone', 4]],
  },
};

// ---------------------------------------------------------------- which rooms this run has

// A room with picks is different every run. Its goal (world/goals.js) and its reward are on the door to
// it, and after the first room there are always two doors (the second room is the first's `other`).
// Nothing is offered twice in a run, so he never does the same thing twice. Layouts don't repeat
// either, if there are enough of them, and what a room offers is never what it offered last time.
// mixes are the enemies it can have. Whichever come, the room is worth the same XP (xp).
// The first gate he ever enters starts in the open, with a plain fight.
let lastRooms = [], lastGoals = [];
function rollRooms(rooms) {
  const road = rooms.filter(r => r.picks), goals = rollGoals(road.length), used = [], layouts = [];
  const from = list => {
    const free = list.filter(k => !used.includes(k)), fresh = free.filter(k => !(lastRooms[layouts.length] || []).includes(k)), k = pick(fresh.length ? fresh : free.length ? free : list);
    used.push(k);
    return k;
  };
  const out = rooms.map(def => {
    const i = road.indexOf(def);
    if (i < 0) return def;
    const first = i === 0 && !G.save.clears, gifts = rollRewards(goals[i]);
    const made = goals[i].map((goal, n) => {
      const own = GOALS[goal].layouts, k = own ? from(own) : G.onlyLayout || (first && def.picks.includes('yard') ? (used.push('yard'), 'yard') : from(def.picks));   // (onlyLayout: for tests)
      const { litter, ...lay } = LAYOUTS[k], kennel = !def.water && !def.web && def.art !== 'vigil';
      if (def.water) lay.blocks = lay.blocks.map(b => (b.k === 'pit' ? penAt(b.x, b.y, b.w, 50) : b));   // a hole wouldn't stay dry
      return { ...lay, ...(kennel && litter ? { litter } : {}), ...def, layout: k, goal, ...(goal === 'rest' && def.art === 'deep' ? { art: 'kennel' } : {}), reward: i ? gifts[n] : null, waves: GOALS[goal].fight ? swell(first || G.onlyLayout ? def.mixes[0] : pick(def.mixes), first) : [] };
    });
    layouts.push(made.map(r => r.layout));
    if (made[1]) made[0].other = made[1];
    return made[0];
  });
  lastRooms = layouts; lastGoals = goals;
  return out;
}
// This run's rooms.
function runRooms() {
  const g = gateNow();
  if (G.run.gate !== g) { G.run.gate = g; G.run.rooms = rollRooms(g.rooms); }
  return G.run.rooms;
}

// ---------------------------------------------------------------- walls

const Blocks = {
  get list() { return (G.room && G.room.blocks) || NO_BLOCKS; },

  // Whether (x, y) is in a block, or within m of one.
  at(x, y, m = 0, list = this.list) {
    for (const b of list) {
      if (b.r ? Math.hypot(x - b.x, y - b.y) < b.r + m : x > b.x - m && x < b.x + b.w + m && y > b.y - m && y < b.y + b.h + m) return true;
    }
    return false;
  },

  // Moves e (x, y) out of them, to m away: at most `most` at a time if it is right inside one.
  push(e, m, most) {
    const { W, H } = G.room;
    for (const b of this.list) {
      if (b.r) {
        const dx = e.x - b.x, dy = e.y - b.y, d = Math.hypot(dx, dy), gap = b.r + m - d;
        if (gap > 0) { e.x += (d > 0.01 ? dx / d : 0) * gap; e.y += (d > 0.01 ? dy / d : 1) * gap; }
        continue;
      }
      const dx = e.x - clamp(e.x, b.x, b.x + b.w), dy = e.y - clamp(e.y, b.y, b.y + b.h), d = Math.hypot(dx, dy);
      if (d > 0) { if (d < m) { e.x += dx / d * (m - d); e.y += dy / d * (m - d); } continue; }
      if (e.x <= b.x || e.x >= b.x + b.w || e.y <= b.y || e.y >= b.y + b.h) {
        // exactly on its edge
        if (e.x <= b.x) e.x = b.x - m; else if (e.x >= b.x + b.w) e.x = b.x + b.w + m; else if (e.y <= b.y) e.y = b.y - m; else e.y = b.y + b.h + m;
        continue;
      }
      // right inside: out by the nearest side with floor beyond it
      const ways = [[b.x - m, e.y], [b.x + b.w + m, e.y], [e.x, b.y - m], [e.x, b.y + b.h + m]];
      const open = ways.filter(([x, y]) => x >= m - 1 && x <= W - m + 1 && y >= m + 9 && y <= H - m + 1 && !this.at(x, y, -1));
      const [x, y] = (open.length ? open : ways).sort((p, q) => Math.hypot(p[0] - e.x, p[1] - e.y) - Math.hypot(q[0] - e.x, q[1] - e.y))[0];
      const gap = Math.hypot(x - e.x, y - e.y), k = Math.min(1, most / gap);
      e.x += (x - e.x) * k; e.y += (y - e.y) * k;
    }
  },

  // Whether nothing stands between two points, or within c of the line between them.
  clear(a, q, c, list = this.list) {
    for (const b of list) {
      const dx = q.x - a.x, dy = q.y - a.y;
      if (b.r) {
        const L2 = dx * dx + dy * dy, t = L2 > 0 ? clamp(((b.x - a.x) * dx + (b.y - a.y) * dy) / L2, 0, 1) : 0;
        if (Math.hypot(a.x + dx * t - b.x, a.y + dy * t - b.y) < b.r + c) return false;
        continue;
      }
      let t0 = 0, t1 = 1;
      for (const [p, d, lo, hi] of [[a.x, dx, b.x - c, b.x + b.w + c], [a.y, dy, b.y - c, b.y + b.h + c]]) {
        if (Math.abs(d) < 1e-6) { if (p <= lo || p >= hi) t0 = 2; continue; }
        const u = (lo - p) / d, v = (hi - p) / d;
        t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
      }
      if (t0 < t1) return false;
    }
    return true;
  },
};
const NO_BLOCKS = [];

// ---------------------------------------------------------------- the way round

// Corners to turn at, and the shortest way from each to every other.
const Nav = {
  off: 60,       // how far out from a block's corner they turn
  room: 49,      // how much room there must be along the way
  every: 0.12,   // how often each of them looks again

  build(room) {
    const nodes = [], o = this.off, add = (x, y) => { if (x > 40 && y > 50 && x < room.W - 40 && y < room.H - 40 && !Blocks.at(x, y, this.room, room.blocks)) nodes.push({ x, y }); };
    for (const b of room.blocks) {
      if (b.r) for (let i = 0; i < 6; i++) add(b.x + Math.cos(i * TAU / 6) * (b.r + o), b.y + Math.sin(i * TAU / 6) * (b.r + o));
      else for (const x of [b.x - o, b.x + b.w + o]) for (const y of [b.y - o, b.y + b.h + o]) add(x, y);
    }
    const n = nodes.length, D = [], next = [];
    for (let i = 0; i < n; i++) {
      D.push(new Float64Array(n).fill(1e9)); next.push(new Int16Array(n).fill(-1));
      for (let j = 0; j < n; j++) if (i === j || Blocks.clear(nodes[i], nodes[j], this.room - 2)) { D[i][j] = dist(nodes[i], nodes[j]); next[i][j] = j; }
    }
    for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (D[i][k] + D[k][j] < D[i][j] - 1e-6) { D[i][j] = D[i][k] + D[k][j]; next[i][j] = next[i][k]; }
    room.nav = { nodes, D, next };
  },

  // Where e should head to reach the goal: null if it can go (or pounce) straight there.
  way(e, goal) {
    if (G.room && G.room.floor && goal) return Floor.way(e, goal);   // (a dungeon floor: world/floor.js)
    if (!Blocks.list.length || !goal) return null;
    if (e.navGoal === goal && e.navRoom === G.room && G.simTime < e.navT) return e.navTo;
    e.navGoal = goal; e.navRoom = G.room; e.navT = G.simTime + this.every;
    return (e.navTo = Blocks.clear(e, goal, 6) ? null : this.find(e, goal));
  },

  find(e, goal) {
    if (!G.room.nav) this.build(G.room);
    const { nodes, D, next } = G.room.nav, n = nodes.length;
    // the corners each of them can see, with as much room to spare as there is
    const seen = q => { for (const c of [26, 14, 4, 0]) { const l = []; for (let i = 0; i < n; i++) if (Blocks.clear(q, nodes[i], c)) l.push(i); if (l.length) return l; } return []; };
    const from = seen(e), to = seen(goal);
    let best = 1e9, bi = -1, bj = -1;
    for (const i of from) {
      const a = dist(e, nodes[i]);
      for (const j of to) { const d = a + D[i][j] + dist(nodes[j], goal); if (d < best) { best = d; bi = i; bj = j; } }
    }
    if (bi < 0) return null;
    // as far along as it can see
    while (bi !== bj && from.includes(next[bi][bj])) bi = next[bi][bj];
    return nodes[bi];
  },
};
