'use strict';
// A copy of tools/dungeons/gen.js, the floor generator in docs/plan/06-dungeons.md. Keep the two the same.

// make(gate, seed, LAYOUTS, floor) gives one floor: a connected map built from the game's real layouts (js/world/layouts.js).
// All in ground units, with y toward the viewer, as in the game.
//
// 1. The gate's shape says which places there are on a loose grid, and which are joined.
// 2. Each place gets a job, by how far it is from the way in.
// 3. Each gets a layout with clear floor where its doorways must go, and the grid is sized to fit.
// 4. Passages join the doorways. Up and down the screen they are always straight.
// 5. check() walks the finished floor. Anything that fails is thrown away, and the next one is tried.
(function (root) {
  const DOOR = 240;          // how wide a passage is
  const DEEP = 200;          // clear floor needed inside a doorway
  const RISE = 452;          // how far behind a room's far edge its back wall would hide the floor: ledge 96 + (16 + 205) / TILT
  const LOW = 160;           // the same for the low walls of a passage
  const LIP = 100;           // what is drawn below a near edge
  const GAP = { x: 480, y: 620 };
  const LONGEST = 1100;      // passage
  const BODY = 49, CELL = 20;   // Nav.room, the biggest body that walks; and the grid check() walks on
  const RUN = 300;           // RUN_SPEED

  // Places that only hold something. (the game only has the hearth so far)
  const SMALL = {
    entry: { W: 900, H: 760, blocks: [] },
    nook: { W: 780, H: 680, blocks: [] },
    dais: { W: 1300, H: 1150, blocks: [] },
  };

  // Three floors each. need of have: how many anchors must break on that floor, and how many there are. The
  // last floor has the gate's own shape, and its portal goes to the boss. The others go to the next floor.
  const F = (shape, need, have) => ({ shape, need, have });
  // (user, 2026-12-03: "make sure every gate has its own unique maps": each gate has three layouts of its own, after
  // its boss, which no other gate uses)
  const GATES = {
    kennel: { name: 'Ashen Kennel', rank: 'E', floors: [F('run', 1, 2), F('runs', 2, 3), F('comb', 2, 3)], color: '#4a9cff', picks: ['yard', 'columns', 'pens', 'run', 'broken', 'bridges', 'cross', 'den'] },
    chapel: { name: 'Drowned Chapel', rank: 'D', floors: [F('cross', 1, 2), F('aisles', 2, 3), F('cathedral', 2, 3)], color: '#3cf0c0', picks: ['yard', 'columns', 'pens', 'run'] },
    silk: { name: 'Silk Hollow', rank: 'D', floors: [F('web', 1, 2), F('torn', 2, 3), F('den', 2, 3)], color: '#ff5c96', picks: ['columns', 'run', 'bridges', 'yard', 'broken', 'cross'] },
    hall: { name: 'Hall of Broken Oaths', rank: 'D', floors: [F('galleries', 1, 2), F('bridges', 2, 3), F('throne', 2, 3)], color: '#e0a848', picks: ['columns', 'broken', 'cross', 'yard'] },
    stair: { name: 'The Long Stair', rank: 'D', floors: [F('flights', 1, 2), F('landings', 2, 3), F('descent', 2, 3)], color: '#8fd024', picks: ['columns', 'run', 'broken', 'cross', 'yard'] },
    garden: { name: 'The Unswept Garden', rank: 'C', floors: [F('path', 2, 3), F('stones', 2, 3), F('ponds', 2, 3)], color: '#ff8fb4', picks: ['columns', 'cross', 'run', 'broken', 'yard'] },
    grove: { name: 'The Drowned Grove', rank: 'C', floors: [F('track', 2, 3), F('burrow', 2, 3), F('coil', 2, 3)], color: '#b8e03c', picks: ['yard', 'columns', 'run', 'pens', 'broken'] },
    moon: { name: 'The Moon Hall', rank: 'C', floors: [F('galleries2', 2, 3), F('stairwell', 2, 3), F('approach', 2, 3)], color: '#ff3a4a', picks: ['columns', 'broken', 'cross', 'yard', 'run'] },
    gallows: { name: 'The Gallows Yard', rank: 'C', floors: [F('cellblock', 2, 3), F('yardring', 2, 3), F('keyhole', 2, 3)], color: '#e9e2d4', picks: ['yard', 'columns', 'pens', 'run', 'broken'] },
  };
  const GOALS = ['fight', 'stones', 'hunt', 'hold', 'traps'];
  // Each floor has a memory, and one of these. The lost hunter is always on floor 1 or 2.
  const FINDS = ['dead', 'wound', 'vault', 'leak'];

  function rngOf(seed) {
    let n = seed | 0;
    const r = () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.int = k => Math.floor(r() * k);
    r.pick = l => l[r.int(l.length)];
    r.mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    return r;
  }

  // ---------------------------------------------------------------- shapes

  // cells are [column, row]; row 0 is the far side. start and portal are indexes (portal can be left to chance).
  // Joins are [a, b] or [a, b, 'cut']: shut until he opens it, so it never counts as a way through.
  const near = cells => {
    const out = [];
    for (let i = 0; i < cells.length; i++) for (let j = i + 1; j < cells.length; j++) if (Math.abs(cells[i][0] - cells[j][0]) + Math.abs(cells[i][1] - cells[j][1]) === 1) out.push([i, j]);
    return out;
  };
  const tree = (n, joins) => {
    const at = Array.from({ length: n }, (_, i) => i), top = i => { while (at[i] !== i) i = at[i]; return i; }, used = [], rest = [];
    for (const e of joins) { const a = top(e[0]), b = top(e[1]); if (a === b) rest.push(e); else { at[a] = b; used.push(e); } }
    return [used, rest];
  };
  const find = (cells, c, r) => cells.findIndex(q => q[0] === c && q[1] === r);
  const joined = (joins, e) => joins.some(j => j.slice(0, 2).includes(e[0]) && j.slice(0, 2).includes(e[1]));

  const SHAPES = {
    // grown from the way in, with up to two loops
    warren(R) {
      const cells = [[1, 2]];
      while (cells.length < 9) {
        const [c, r] = R.pick(cells), [dc, dr] = R.pick([[1, 0], [-1, 0], [0, -1], [0, 1]]), x = c + dc, y = r + dr;
        if (x >= 0 && x < 4 && y >= 0 && y < 3 && find(cells, x, y) < 0) cells.push([x, y]);
      }
      const [t, rest] = tree(cells.length, R.mix(near(cells)));
      return { cells, joins: [...t, ...R.mix(rest).slice(0, 2)], start: 0 };
    },
    // a ring of rooms round a middle. The portal is in the middle
    cloister(R) {
      const cells = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push([c, r]);
      const start = 7, mid = 4, all = near(cells);
      return { cells, joins: [...all.filter(e => !e.includes(mid)), ...R.mix(all.filter(e => e.includes(mid) && !e.includes(start))).slice(0, 2)], start, portal: mid };
    },
    // dead ends off a hub. The only loops are curtains to cut through
    burrow(R) {
      const cells = [[1, 2], [1, 1]], joins = [[0, 1]], ends = {};
      for (let go = 0; cells.length < 9 && go < 2000; go++) {
        const i = 1 + R.int(cells.length - 1), [c, r] = cells[i], [dc, dr] = R.pick([[1, 0], [-1, 0], [0, -1], [0, 1]]), x = c + dc, y = r + dr;
        if (x < 0 || x > 3 || y < 0 || y > 2 || find(cells, x, y) >= 0 || (ends[i] || 0) >= (i === 1 ? 3 : 2)) continue;
        ends[i] = (ends[i] || 0) + 1;
        cells.push([x, y]); joins.push([i, cells.length - 1]);
      }
      const spare = near(cells).filter(e => !e.includes(0) && !joined(joins, e));
      return { cells, joins: [...joins, ...R.mix(spare).slice(0, 2).map(e => [...e, 'cut'])], start: 0 };
    },
    // one long way up the middle, with rooms either side. The portal is at the end of it
    procession(R) {
      const all = [3, 2, 1, 0].map(r => [1, r]);
      for (const r of [0, 1, 2]) for (const c of [0, 2]) all.push([c, r]);
      const drop = find(all, R.pick([0, 2]), 0), cells = all.filter((_, i) => i !== drop), next = near(cells);
      const sides = next.filter(([a, b]) => cells[a][1] === cells[b][1]);
      const ups = next.filter(([a, b]) => cells[a][0] === cells[b][0] && cells[a][0] !== 1);
      return { cells, joins: [[0, 1], [1, 2], [2, 3], ...sides, R.pick(ups)], start: 0, portal: 3 };
    },
    // it starts at the top and goes down a flight at a time, from one side to the other and back
    descent(R) {
      const cells = [], joins = [], first = R.pick([0, 2]), down = [first, 2 - first];   // (which side each way down is on)
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) cells.push([c, r]);
        joins.push([r * 3, r * 3 + 1], [r * 3 + 1, r * 3 + 2]);
        if (r) joins.push([(r - 1) * 3 + down[r - 1], r * 3 + down[r - 1]]);
      }
      // a ledge to drop from: one way, and never needed
      const r = R.int(2);
      return { cells, joins: [...joins, [r * 3 + 1, r * 3 + 4, 'cut']], start: 2 - first, portal: 6 + first };
    },
    // a coil, like something asleep round what it keeps: one way spirals in from an outside corner to the portal in the
    // middle, with a single way across between two of its turns
    coil(R) {
      const ring = [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [1, 0], [0, 0], [0, 1], [1, 1]], flip = R() < 0.5;
      const cells = ring.map(([c, r]) => [flip ? 2 - c : c, r]), joins = [];
      for (let i = 0; i + 1 < cells.length; i++) joins.push([i, i + 1]);
      joins.push(R.pick([[1, 8], [3, 8], [5, 8]]));
      return { cells, joins, start: 0, portal: 8 };
    },
    // ---- each gate's own (the older shapes above are kept for the test maps)
    // from cells and joins given as [c, r] pairs: a layout. start and portal are cells, or indexes
    // ASHEN KENNEL. run: one long run between the cages, the way in from below, cages off both sides of it
    run(R) {
      const s = 1 + R.int(2), cells = [[s, 2], [0, 1], [1, 1], [2, 1], [3, 1]], joins = [[0, 1 + s], [1, 2], [2, 3], [3, 4]];
      for (const c of R.mix([0, 1, 2, 3]).slice(0, 3)) { cells.push([c, 0]); joins.push([1 + c, cells.length - 1]); }
      const low = R.pick([0, 1, 2, 3].filter(c => c !== s)); cells.push([low, 2]); joins.push([1 + low, cells.length - 1]);
      const tops = cells.map((q, i) => [q, i]).filter(([q]) => q[1] === 0).sort((a, b) => Math.abs(b[0][0] - s) - Math.abs(a[0][0] - s));
      return { cells, joins, start: 0, portal: tops[0][1] };
    },
    // runs: two runs, near and far, with two ways between them
    runs(R) {
      const cells = [], joins = [];
      for (const r of [2, 0]) for (let c = 0; c < 4; c++) cells.push([c, r]);
      for (let c = 0; c < 3; c++) joins.push([c, c + 1], [4 + c, 5 + c]);
      for (const c of R.mix([0, 1, 2, 3]).slice(0, 2)) { cells.push([c, 1]); joins.push([c, cells.length - 1], [4 + c, cells.length - 1]); }
      const e = R.pick([0, 3]);
      return { cells, joins, start: e, portal: 4 + (3 - e) };
    },
    // comb: a run along the near side, and long dead ends of cages going back from it
    comb(R) {
      const e = R.pick([0, 3]), cells = [[0, 2], [1, 2], [2, 2], [3, 2]], joins = [[0, 1], [1, 2], [2, 3]], tops = [];
      for (const c of [0, 1, 2, 3].filter(c => c !== (e ? 1 : 2) || R() < 0.3).slice(0, 3)) { cells.push([c, 1], [c, 0]); joins.push([c, cells.length - 2], [cells.length - 2, cells.length - 1]); tops.push([c, cells.length - 1]); }
      const far = tops.sort((a, b) => Math.abs(b[0] - e) - Math.abs(a[0] - e))[0][1];
      const pair = tops.find(([c]) => tops.some(([d]) => d === c + 1));
      if (pair) joins.push([pair[1], tops.find(([d]) => d === pair[0] + 1)[1], 'cut']);
      return { cells, joins, start: e, portal: far };
    },
    // DROWNED CHAPEL. cross: the nave up the middle to the altar, the transept across it, chapels by the door
    cross(R) {
      const cells = [[1, 3], [1, 2], [1, 1], [1, 0], [0, 1], [2, 1], [0, 3], [2, 3]], joins = [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [0, 6], [0, 7]];
      const sd = R.pick([0, 2]); cells.push([sd, 2]); joins.push([sd ? 5 : 4, 8], [sd ? 7 : 6, 8]);
      return { cells, joins, start: 0, portal: 3 };
    },
    // aisles: the nave with an aisle each side, crossing at the transept and once more
    aisles(R) {
      const cells = [[1, 3], [1, 2], [1, 1], [1, 0]], joins = [[0, 1], [1, 2], [2, 3]];
      for (const c of [0, 2]) { const b = cells.length; cells.push([c, 3], [c, 2], [c, 1]); joins.push([b, b + 1], [b + 1, b + 2], [b + 2, 2]); }
      const r = R.pick([2, 3]), c = R.pick([0, 2]); joins.push([find(cells, c, r), find(cells, 1, r)]);
      return { cells, joins, start: 0, portal: 3 };
    },
    // cathedral: a long transept, chapels round the altar, a porch at the door
    cathedral(R) {
      const cells = [[1, 3], [1, 2], [1, 1], [1, 0], [0, 1], [2, 1], [3, 1], [0, 0], [2, 0], [R.pick([0, 2]), 3]], joins = [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [5, 6], [4, 7], [5, 8], [0, 9]];
      joins.push(R() < 0.5 ? [3, 7, 'cut'] : [3, 8, 'cut']);
      return { cells, joins, start: 0, portal: 3 };
    },
    // SILK HOLLOW. web: strands out from the middle and round it, some of the round ones torn
    web(R) {
      const cells = [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]], joins = [[0, 1], [0, 2], [0, 3], [0, 4]];
      const ring = [[5, 1], [5, 2], [6, 1], [6, 3], [7, 2], [7, 4], [8, 3], [8, 4]];
      for (let k = 0; k < 8; k += 2) { const both = R() < 0.35; if (both) joins.push(ring[k], ring[k + 1]); else joins.push(R.pick([ring[k], ring[k + 1]])); }
      const st = R.pick([7, 8]);
      return { cells, joins, start: st };
    },
    // torn: the round strands hold, but most of the ones to the middle are torn: only two are left
    torn(R) {
      const cells = [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]];
      const joins = [[5, 1], [5, 2], [6, 1], [6, 3], [7, 2], [7, 4], [8, 3], [8, 4]], ends = R.pick([[1, 4], [2, 3]]);
      joins.push([0, ends[0]], [0, ends[1]]);
      for (const k of [1, 2, 3, 4].filter(k => !ends.includes(k))) joins.push([0, k, 'cut']);
      return { cells, joins, start: R.pick([7, 8]) };
    },
    // den: she keeps the middle. Only the far strand reaches it; the way round is broken once
    den(R) {
      const cells = [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2], [0, 0], [2, 0], [0, 2], [2, 2]];
      const gap = R.pick([[7, 2], [8, 3]]), joins = [[5, 1], [5, 2], [6, 1], [6, 3], [7, 2], [7, 4], [8, 3], [8, 4]].filter(j => !(j[0] === gap[0] && j[1] === gap[1]));
      joins.push([0, 1], [0, 2, 'cut'], [0, 3, 'cut']);
      return { cells, joins, start: 4, portal: 0 };
    },
    // HALL OF BROKEN OATHS. galleries: two long galleries side by side, crossing at the top to the dais, and once below
    galleries(R) {
      const cells = [[0, 3], [0, 2], [0, 1], [2, 3], [2, 2], [2, 1], [1, 1], [1, 0]], joins = [[0, 1], [1, 2], [3, 4], [4, 5], [2, 6], [6, 5], [6, 7]];
      const r = R.pick([2, 3]); cells.push([1, r]); joins.push([find(cells, 0, r), 8], [8, find(cells, 2, r)]);
      const e = R.pick([0, 3]);
      return { cells, joins, start: e, portal: 7 };
    },
    // bridges: the galleries go all the way back. One bridge between them stands, one is broken
    bridges(R) {
      const cells = [], joins = [];
      for (const c of [0, 2]) { const b = cells.length; for (let r = 3; r >= 0; r--) cells.push([c, r]); joins.push([b, b + 1], [b + 1, b + 2], [b + 2, b + 3]); }
      const [r1, r2] = R.mix([1, 2]), e = R.pick([0, 4]);
      cells.push([1, r1]); joins.push([find(cells, 0, r1), 8], [8, find(cells, 2, r1)]);
      cells.push([1, r2]); joins.push(R() < 0.5 ? [find(cells, 0, r2), 9] : [9, find(cells, 2, r2)]); joins.push(joins[joins.length - 1][0] === 9 ? [find(cells, 0, r2), 9, 'cut'] : [9, find(cells, 2, r2), 'cut']);
      return { cells, joins, start: e, portal: e ? 3 : 7 };
    },
    // throne: in by the middle, round by the galleries to the high hall, and the throne in the middle of it
    throne(R) {
      const cells = [[1, 3], [0, 3], [2, 3], [0, 2], [2, 2], [0, 1], [2, 1], [0, 0], [1, 0], [2, 0]], joins = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 7], [6, 9], [7, 8], [8, 9]];
      cells.push([1, 2]); joins.push([0, 10], R() < 0.5 ? [3, 10, 'cut'] : [4, 10, 'cut']);
      return { cells, joins, start: 0, portal: 8 };
    },
    // THE LONG STAIR. flights: a narrow stair, two wide, from the top down, turning at each end of each flight
    flights(R) {
      const cells = [], joins = [], first = R.pick([0, 1]), drop = r => (r % 2 ? first : 1 - first);   // (the side the way down from row r - 1 is on)
      for (let r = 0; r < 4; r++) { cells.push([0, r], [1, r]); joins.push([r * 2, r * 2 + 1]); if (r) joins.push([(r - 1) * 2 + drop(r), r * 2 + drop(r)]); }
      const side = R.int(4); cells.push([2, side]); joins.push([side * 2 + 1, 8]);
      return { cells, joins, start: 1 - drop(1), portal: 6 + (1 - drop(3)) };
    },
    // landings: a wide stair, four across, two flights, and a landing hung below
    landings(R) {
      const cells = [], joins = [], first = R.pick([0, 3]);
      for (let r = 0; r < 2; r++) { for (let c = 0; c < 4; c++) cells.push([c, r]); for (let c = 0; c < 3; c++) joins.push([r * 4 + c, r * 4 + c + 1]); }
      joins.push([first, 4 + first]);
      const low = R.pick([0, 1, 2, 3].filter(c => c !== 3 - first)); cells.push([low, 2]); joins.push([4 + low, 8]);
      return { cells, joins, start: 3 - first, portal: 4 + (3 - first) };
    },
    // THE UNSWEPT GARDEN. path: a path round a pond that doesn't quite close, and a tea house off it
    path(R) {
      const ring = [[1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], flip = R() < 0.5, cells = ring.map(([c, r]) => [flip ? 2 - c : c, r]), joins = [];
      for (let i = 0; i + 1 < cells.length; i++) joins.push([i, i + 1]);
      cells.push([3, 1]); joins.push([find(cells, 2, 1), 8]);
      return { cells, joins, start: 0, portal: 7 };
    },
    // stones: the path all the way round, and stepping stones straight across the pond
    stones(R) {
      const cells = [[1, 2], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 1]], joins = [];
      for (let i = 0; i < 8; i++) joins.push([i, (i + 1) % 8]);
      joins.push(...(R() < 0.5 ? [[2, 8], [8, 6]] : [[0, 8, 'cut'], [8, 4]]));
      return { cells, joins, start: 0, portal: 4 };
    },
    // ponds: two ponds, the path round both, and the shrine at the far side
    ponds(R) {
      const cells = [], joins = [];
      for (const r of [2, 0]) for (let c = 0; c < 4; c++) cells.push([c, r]);
      for (let c = 0; c < 3; c++) joins.push([c, c + 1], [4 + c, 5 + c]);
      cells.push([0, 1], [3, 1]); joins.push([0, 8], [8, 4], [3, 9], [9, 7]);
      const e = R.pick([1, 2]); cells.push([e, 1]); joins.push([e, 10, 'cut'], [4 + e, 10]);
      return { cells, joins, start: e === 1 ? 2 : 1, portal: e === 1 ? 5 : 6 };
    },
    // THE DROWNED GROVE. track: one long winding way, the way a snake went, with nothing off it
    track(R) {
      for (let go = 0; go < 400; go++) {
        const cells = [[R.int(4), 2]];
        while (cells.length < 9) {
          const [c, r] = cells[cells.length - 1], opts = [[1, 0], [-1, 0], [0, -1], [0, 1]].map(([dc, dr]) => [c + dc, r + dr]).filter(([x, y]) => x >= 0 && x < 4 && y >= 0 && y < 3 && find(cells, x, y) < 0);
          if (!opts.length) break;
          cells.push(R.pick(opts));
        }
        if (cells.length < 9) continue;
        const joins = cells.slice(1).map((_, i) => [i, i + 1]), short = near(cells).filter(e => Math.abs(e[0] - e[1]) > 2);
        if (short.length) joins.push([...R.pick(short), 'cut']);
        return { cells, joins, start: 0, portal: 8 };
      }
      return SHAPES.coil(R);
    },
    // courts joined nearly every way
    courts(R) {
      const cells = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) cells.push([c, r]);
      const [t, rest] = tree(cells.length, R.mix(near(cells)));
      return { cells, joins: [...t, ...R.mix(rest).slice(0, 3)], start: 6 + R.int(3) };
    },
    // THE GALLOWS YARD. cellblock: one long passage, with cells off it above and below
    cellblock(R) {
      const cells = [[0, 1], [1, 1], [2, 1], [3, 1]], joins = [[0, 1], [1, 2], [2, 3]];
      // (a cell off every stretch of it, and one stretch with a cell on both sides)
      const both = R.int(4);
      for (let c = 0; c < 4; c++) for (const r of c === both ? [0, 2] : [R.int(2) ? 0 : 2]) { cells.push([c, r]); joins.push([c, cells.length - 1]); }
      return { cells, joins, start: R.int(2) ? 0 : 3 };
    },
    // yardring: a ring of rooms round an empty middle, two ways round to the far side
    yardring(R) {
      const cells = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]];
      return { cells, joins: cells.map((_, i) => [i, (i + 1) % 8]), start: 5, portal: 1 };
    },
    // keyhole: a narrow way in, opening on a wide far end
    keyhole(R) {
      const cells = [[1, 2], [1, 1], [0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1], [2, 1]];
      return { cells, joins: [[0, 1], [1, 3], [3, 2], [3, 4], [4, 5], [2, 6], [5, 7], [4, 8], [8, 7, 'cut'], [1, 6, 'cut']], start: 0, portal: R.pick([6, 7]) };
    },
    // THE MOON HALL. galleries2: two long galleries side by side, joined at both ends and once (by chance) between
    galleries2(R) {
      const cells = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 2], [1, 2], [2, 2], [3, 2], [0, 1], [3, 1]];
      const mid = R.int(2) ? 1 : 2, joins = [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 8], [8, 4], [3, 9], [9, 7]];
      cells.push([mid, 1]); joins.push([mid, 10], [10, 4 + mid, 'cut']);
      return { cells, joins, start: 4 + R.int(4), portal: R.int(4) };
    },
    // stairwell: a zigzag climbing from one corner to the other, landings off each turn, one way back cut through
    stairwell(R) {
      const flip = R.int(2), cells = [[0, 2], [1, 2], [1, 1], [2, 1], [2, 0], [3, 0], [0, 1], [3, 1], [0, 0], [3, 2]].map(([c, r]) => [flip ? 3 - c : c, r]);
      return { cells, joins: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6], [6, 8], [5, 7], [7, 9], [3, 7, 'cut'], [2, 6, 'cut']], start: 0, portal: 5 };
    },
    // approach: two ways in that meet in a wide middle, and the hall's far end across the whole width
    approach(R) {
      const cells = [[1, 2], [2, 2], [1, 1], [2, 1], [0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1]];
      return { cells, joins: [[0, 2], [1, 3], [2, 3], [2, 5], [3, 6], [5, 4], [6, 7], [4, 8], [7, 9], [5, 6, 'cut'], [8, 2, 'cut']], start: R.int(2), portal: R.pick([4, 7]) };
    },
  };

  // ---------------------------------------------------------------- doorways

  // Where the middle of a doorway can be on each edge of a layout: [from, to] spans.
  function doorways(lay) {
    if (lay.doors) return lay.doors;
    const { W, H, blocks } = lay, h = DOOR / 2, edge = h + 60;
    const hit = (x0, y0, x1, y1) => blocks.some(b => (b.r ? b.x + b.r > x0 && b.x - b.r < x1 && b.y + b.r > y0 && b.y - b.r < y1 : b.x + b.w > x0 && b.x < x1 && b.y + b.h > y0 && b.y < y1));
    const spans = (len, box) => {
      const out = [];
      let from = null, last = null;
      for (let m = edge; m <= len - edge; m += CELL) {
        if (!hit(...box(m))) { if (from === null) from = m; last = m; } else if (from !== null) { out.push([from, last]); from = null; }
      }
      if (from !== null) out.push([from, last]);
      return out;
    };
    return (lay.doors = {
      n: spans(W, m => [m - h, 0, m + h, DEEP]), s: spans(W, m => [m - h, H - DEEP, m + h, H]),
      w: spans(H, m => [0, m - h, DEEP, m + h]), e: spans(H, m => [W - DEEP, m - h, W, m + h]),
    });
  }
  const flipped = (W, l) => l && l.map(([x, y, w, h, s]) => (w === undefined ? [W - x, y] : [W - x - w, y, w, h, s]));
  const mirror = l => ({ ...l, flip: true, doors: null, blocks: l.blocks.map(b => ({ ...b, x: b.r ? l.W - b.x : l.W - b.x - b.w })), spots: flipped(l.W, l.spots), planks: flipped(l.W, l.planks), plates: flipped(l.W, l.plates) });

  // ---------------------------------------------------------------- one try

  function hops(n, joins, from) {
    const d = Array(n).fill(99), q = [from];
    d[from] = 0;
    while (q.length) {
      const a = q.shift();
      for (const [x, y, cut] of joins) {
        if (cut || (x !== a && y !== a)) continue;
        const b = x === a ? y : x;
        if (d[b] > d[a] + 1) { d[b] = d[a] + 1; q.push(b); }
      }
    }
    return d;
  }

  function attempt(id, seed, LAYOUTS, floor, dealt) {
    const G = { ...GATES[id], ...GATES[id].floors[floor] }, R = rngOf(seed), S = SHAPES[G.shape](R), n = S.cells.length, all = S.cells.map((_, i) => i);
    const from = all.map(i => hops(n, S.joins, i)), at = from[S.start], deg = all.map(i => S.joins.filter(j => !j[2] && (j[0] === i || j[1] === i)).length);
    if (at.includes(99)) return 'not all joined';

    // jobs
    const job = Array(n).fill(null), free = () => R.mix(all.filter(i => !job[i]));
    const best = score => { const l = free().map(i => [score(i), i]).sort((a, b) => b[0] - a[0]); return l.length ? l[0][1] : -1; };
    job[S.start] = 'entry';
    const far = Math.max(...at), portal = S.portal === undefined ? R.pick(all.filter(i => at[i] >= far - (G.shape === 'courts' ? 2 : 1) && i !== S.start)) : S.portal;
    if (at[portal] < 2) return 'portal too near';
    job[portal] = 'portal';
    // the first anchor is close to the way in, and the rest as far from each other as they can be
    const anchors = [];
    for (let k = 0; k < G.have; k++) {
      const i = best(q => (k ? Math.min(...anchors.map(a => from[a][q])) * 10 + (deg[q] === 1 ? 4 : 0) : -Math.abs(at[q] - 1.5) * 10) + R() * 4);
      if (i < 0) return 'no place left';
      job[i] = 'anchor'; anchors.push(i);
    }
    // a fire about half way. The two rewards are off the straight way to the portal, if they can be, and apart
    const off = q => at[q] + from[portal][q] - at[portal];
    for (const what of ['camp', 'memory', 'find']) {
      const i = best(q => (what === 'camp' ? -Math.abs(at[q] - at[portal] / 2) : off(q) * 10 - deg[q] * 4 + (what === 'find' ? from[job.indexOf('memory')][q] * 4 : 0)));
      if (i < 0) return 'no place left';
      job[i] = what;
    }
    for (const i of free()) job[i] = 'hall';

    // layouts with clear floor for every doorway they need
    const used = {}, places = [];
    for (const i of all) {
      const [c, r] = S.cells[i], sides = S.joins.filter(j => j[0] === i || j[1] === i).map(j => S.cells[j[0] === i ? j[1] : j[0]]).map(([x, y]) => (x > c ? 'e' : x < c ? 'w' : y > r ? 's' : 'n'));
      const fits = l => sides.every(s => doorways(l)[s].length);
      const goal = job[i] === 'anchor' ? dealt.goals[floor][anchors.indexOf(i)] : null;
      const only = { entry: 'entry', portal: 'dais', find: 'nook', memory: 'nook', camp: 'hearth' }[job[i]];
      const names = only ? [only] : R.mix(goal === 'traps' ? ['teeth', 'rows'] : G.picks).sort((a, b) => (used[a] || 0) - (used[b] || 0));
      let lay = null, name = null;
      for (const k of names) {
        let l = { ...(SMALL[k] || LAYOUTS[k]), doors: null };
        if (id === 'chapel' || id === 'grove') l.blocks = l.blocks.map(b => (b.k === 'pit' ? { ...b, k: 'pen', h: 50 } : b));   // (as rollRooms does)
        if (R() < 0.5) l = mirror(l);
        if (fits(l)) { lay = l; name = k; break; }
      }
      if (!lay) return 'no layout fits';
      used[name] = (used[name] || 0) + 1;
      places.push({ i, cell: S.cells[i], job: job[i], goal, find: job[i] === 'find' ? dealt.finds[floor] : null, off: off(i), layout: name, lay, W: lay.W, H: lay.H, hops: at[i] });
    }

    // the grid, sized to what is in it
    const cols = [], rows = [], X = [], Y = [];
    for (const p of places) { const [c, r] = p.cell; cols[c] = Math.max(cols[c] || 0, p.W); rows[r] = Math.max(rows[r] || 0, p.H); }
    const lay = (sizes, out, gap) => { let v = 0; for (let k = 0; k < sizes.length; k++) if (sizes[k]) { out[k] = v; v += sizes[k] + gap; } };
    lay(cols, X, GAP.x); lay(rows, Y, GAP.y);

    // set them down somewhere in their squares, until the passages meet
    let bad = 'passages do not meet';
    for (let go = 0; go < 40; go++) {
      const loose = go < 30 ? 0.6 : 0.2, set = (v, room) => Math.round((v + room * (0.5 + (R() - 0.5) * loose)) / CELL) * CELL;
      for (const p of places) { const [c, r] = p.cell; p.x = set(X[c], cols[c] - p.W); p.y = set(Y[r], rows[r] - p.H); }
      const ways = [];
      for (const [a, b, cut] of S.joins) { const w = join(places[a], places[b], R); if (!w) break; ways.push({ a, b, cut: !!cut, ...w }); }
      if (ways.length < S.joins.length) continue;
      const map = { gate: id, floor, seed, G, places, ways, start: S.start, portal, anchors, W: 0, H: 0 };
      frameIt(map);
      bad = check(map);
      if (!bad) return map;
    }
    return bad;
  }

  const meet = (A, B) => A.flatMap(a => B.map(b => [Math.max(a[0], b[0]), Math.min(a[1], b[1])])).filter(s => s[1] >= s[0]);
  const spot = (R, [a, b]) => Math.round((a + (b - a) * (0.15 + R() * 0.7)) / CELL) * CELL;
  // The passage between two places: its floor, in rectangles, and its doorways.
  function join(a, b, R) {
    const h = DOOR / 2, span = (p, s, o) => doorways(p.lay)[s].map(q => q.map(v => v + o));
    if (a.cell[0] === b.cell[0]) {
      if (a.cell[1] > b.cell[1]) [a, b] = [b, a];
      const both = meet(span(a, 's', a.x), span(b, 'n', b.x)), y0 = a.y + a.H, y1 = b.y;
      if (!both.length || y1 - y0 > LONGEST) return null;
      const m = spot(R, R.pick(both));
      return { dir: 'v', len: y1 - y0, floor: [{ x: m - h, y: y0, w: DOOR, h: y1 - y0 }], doors: [[m, y0], [m, y1]] };
    }
    if (a.cell[0] > b.cell[0]) [a, b] = [b, a];
    const A = span(a, 'e', a.y), B = span(b, 'w', b.y), both = meet(A, B), x0 = a.x + a.W, x1 = b.x;
    if (both.length) {
      if (x1 - x0 > LONGEST) return null;
      const m = spot(R, R.pick(both));
      return { dir: 'h', len: x1 - x0, floor: [{ x: x0, y: m - h, w: x1 - x0, h: DOOR }], doors: [[x0, m], [x1, m]] };
    }
    // two corners, with the turn in the gap between columns
    const ya = spot(R, R.pick(A)), yb = spot(R, R.pick(B)), mid = Math.round((x0 + x1) / 2 / CELL) * CELL, tall = Math.abs(ya - yb), len = x1 - x0 + tall;
    if (len > LONGEST || tall < DOOR + LOW) return null;   // (or the nearer half's wall would hide the other half)
    return { dir: 'z', len, floor: [{ x: x0, y: ya - h, w: mid + h - x0, h: DOOR }, { x: mid - h, y: Math.min(ya, yb) - h, w: DOOR, h: tall + DOOR }, { x: mid - h, y: yb - h, w: x1 - mid + h, h: DOOR }], doors: [[x0, ya], [x1, yb]] };
  }

  // Moves it all so that its corner is at (0, 0).
  function frameIt(m) {
    const x0 = Math.min(...m.places.map(p => p.x)) - 200, y0 = Math.min(...m.places.map(p => p.y)) - 600;
    for (const p of m.places) { p.x -= x0; p.y -= y0; p.cx = p.x + p.W / 2; p.cy = p.y + p.H / 2; }
    for (const w of m.ways) { for (const f of w.floor) { f.x -= x0; f.y -= y0; } w.doors = w.doors.map(([x, y]) => [x - x0, y - y0]); }
    m.W = Math.max(...m.places.map(p => p.x + p.W)) + 200;
    m.H = Math.max(...m.places.map(p => p.y + p.H)) + 200;
  }

  // ---------------------------------------------------------------- checking

  // Where the middle of a body this size can stand (ok), on a grid. open: with the cuts open
  function grid(m, body = BODY, open = false) {
    const w = Math.ceil(m.W / CELL), h = Math.ceil(m.H / CELL), floor = new Uint8Array(w * h), ok = new Uint8Array(w * h), N = v => Math.round(v / CELL);
    const fill = (x, y, W, H) => { for (let j = N(y); j < N(y + H); j++) floor.fill(1, j * w + N(x), j * w + N(x + W)); };
    for (const p of m.places) fill(p.x, p.y, p.W, p.H);
    for (const q of m.ways) if (!q.cut || open) for (const f of q.floor) fill(f.x, f.y, f.w, f.h);
    // room to stand: floor all round it
    const reach = Math.ceil(body / CELL), disc = [];
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if (Math.hypot(Math.max(0, Math.abs(i) - 0.5), Math.max(0, Math.abs(j) - 0.5)) * CELL < body) disc.push(j * w + i);
    for (let j = reach; j < h - reach; j++) for (let c = j * w + reach; c < (j + 1) * w - reach; c++) if (floor[c]) ok[c] = disc.every(o => floor[c + o]) ? 1 : 0;
    // and nothing in the way
    for (const p of m.places) for (const b of p.lay.blocks) {
      const x = b.x + p.x, y = b.y + p.y, [x0, y0, x1, y1] = b.r ? [x - b.r, y - b.r, x + b.r, y + b.r] : [x, y, x + b.w, y + b.h];
      for (let j = Math.floor((y0 - body) / CELL); j <= (y1 + body) / CELL; j++) for (let i = Math.floor((x0 - body) / CELL); i <= (x1 + body) / CELL; i++) {
        const px = (i + 0.5) * CELL, py = (j + 0.5) * CELL, d = b.r ? Math.hypot(px - x, py - y) - b.r : Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1));
        if (d < body) ok[j * w + i] = 0;
      }
    }
    return { w, h, ok };
  }
  // How far it is to walk from a point to everywhere.
  function walk(g, x, y) {
    const { w, h, ok } = g, d = new Float32Array(w * h).fill(1e9), s = Math.floor(y / CELL) * w + Math.floor(x / CELL);
    if (!ok[s]) return d;
    const B = [[s]], steps = [[1, 10], [-1, 10], [w, 10], [-w, 10], [w + 1, 14], [w - 1, 14], [1 - w, 14], [-w - 1, 14]];
    d[s] = 0;
    for (let k = 0; k < B.length; k++) for (const c of B[k] || []) {
      if (d[c] !== k) continue;
      for (const [o, n] of steps) if (ok[c + o] && d[c + o] > k + n) { d[c + o] = k + n; (B[k + n] = B[k + n] || []).push(c + o); }
    }
    for (let i = 0; i < d.length; i++) if (d[i] < 1e9) d[i] *= CELL / 10;
    return d;
  }
  const cellAt = (g, x, y) => Math.floor(y / CELL) * g.w + Math.floor(x / CELL);
  // The clear point nearest the middle of a place.
  function stand(g, p) {
    let best = null, bd = 1e9;
    for (let j = Math.floor(p.y / CELL); j < (p.y + p.H) / CELL; j++) for (let i = Math.floor(p.x / CELL); i < (p.x + p.W) / CELL; i++) {
      const x = (i + 0.5) * CELL, y = (j + 0.5) * CELL, d = Math.hypot(x - p.cx, y - p.cy);
      if (g.ok[j * g.w + i] && d < bd) { bd = d; best = { x, y }; }
    }
    return best;
  }

  const over = (a, b, mx = 0, my = mx) => a.x - mx < b.x + b.w && a.x + a.w + mx > b.x && a.y - my < b.y + b.h && a.y + a.h + my > b.y;
  // What is wrong with a map, or null.
  function check(m) {
    const rooms = m.places.map(p => ({ x: p.x, y: p.y, w: p.W, h: p.H, i: p.i })), bits = m.ways.flatMap(q => q.floor.map(f => ({ ...f, q })));
    for (const a of rooms) for (const b of rooms) if (a !== b && over(a, b, 120)) return 'places touch';
    for (const f of bits) for (const a of rooms) if (over(f, a, f.q.a === a.i || f.q.b === a.i ? -1 : 60)) return 'a passage runs into a place';
    for (const f of bits) for (const e of bits) if (f.q !== e.q && over(f, e, 60)) return 'passages touch';
    // no wall may hide any floor. Behind a back wall there is only the passage that comes through it
    for (const a of rooms) {
      const wall = { x: a.x, y: a.y - RISE - LIP, w: a.w, h: RISE + LIP };
      if (rooms.some(b => b !== a && over(wall, b))) return 'a wall hides a place';
      if (bits.some(f => over(wall, f) && !(f.q.dir === 'v' && Math.abs(f.y + f.h - a.y) < 1))) return 'a wall hides a passage';
    }
    for (const f of bits) {
      if (f.q.dir === 'v') continue;
      const wall = { x: f.x, y: f.y - LOW, w: f.w, h: LOW };
      if (rooms.some(b => b.i !== f.q.a && b.i !== f.q.b && over(wall, b)) || bits.some(e => e.q !== f.q && over(wall, e))) return 'a low wall hides floor';
    }
    // the biggest body can walk everywhere, with every cut still shut
    const g = grid(m), s0 = stand(g, m.places[m.start]), d = walk(g, s0.x, s0.y);
    for (const p of m.places) {
      const s = stand(g, p);
      if (!s || d[cellAt(g, s.x, s.y)] > 1e8) return 'a place is cut off';
      p.walk = d[cellAt(g, s.x, s.y)];
      // and to within reach of whatever a goal puts there
      if (p.goal && p.lay.spots) for (const [x, y] of p.lay.spots) {
        let ok = false;
        for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) ok = ok || d[cellAt(g, p.x + x + i * CELL, p.y + y + j * CELL)] < 1e8;
        if (!ok) return 'a goal is cut off';
      }
    }
    if (m.places[m.portal].walk < Math.max(...m.places.map(p => p.walk)) * 0.45) return 'portal too near';
    return null;
  }

  // ---------------------------------------------------------------- how long one takes

  // Four hunters, who all finish at the portal:
  // known    knows the map, breaks the anchors he needs, and takes the shortest way
  // lost     the same, but knows nothing, has no help, and keeps going to the nearest place he hasn't been
  // explore  knows the map. The anchors he needs, the fire, both rewards and the light
  // all      knows the map, and goes everywhere
  // The last two always go to whatever is nearest next, so they aren't the shortest there could be.
  // fights: the anchors each breaks.
  function routes(m) {
    const need = m.G.need, g = grid(m), all = m.places.map(p => p.i), at = m.places.map(p => stand(g, p));
    const W = at.map(s => walk(g, s.x, s.y)), D = W.map(d => at.map(q => d[cellAt(g, q.x, q.y)]));
    const next = all.map(i => m.ways.filter(w => !w.cut && (w.a === i || w.b === i)).map(w => (w.a === i ? w.b : w.a)));
    // what he goes through on the way from a to b
    const trail = (a, b) => {
      const out = [b];
      while (out[0] !== a) {
        const c = out[0], o = next[c].filter(q => D[a][q] < D[a][c]).sort((p, q) => D[a][p] + D[p][c] - D[a][q] - D[q][c])[0];
        if (o === undefined) throw Error('no trail');
        out.unshift(o);
      }
      return out;
    };
    const passed = seq => { const out = new Set(); for (let k = 1; k < seq.length; k++) for (const q of trail(seq[k - 1], seq[k])) out.add(q); return [...out]; };

    let best = { len: 1e9 };
    const go = (left, len, seq) => {
      const now = seq[seq.length - 1];
      if (len >= best.len) return;
      if (!left) { if (len + D[now][m.portal] < best.len) best = { len: len + D[now][m.portal], seq: [...seq, m.portal] }; return; }
      for (const a of m.anchors) if (!seq.includes(a)) go(left - 1, len + D[now][a], [...seq, a]);
    };
    go(need, 0, [m.start]);

    const seen = new Set([m.start]);
    let now = m.start, len = 0, broke = 0;
    while (broke < need || !seen.has(m.portal)) {
      const to = [...seen].flatMap(s => next[s]).filter(q => !seen.has(q)).sort((a, b) => D[now][a] - D[now][b])[0];
      len += D[now][to]; now = to; seen.add(to);
      if (m.anchors.includes(to)) broke++;
    }

    const light = 2 * W[m.light.i][cellAt(g, m.light.x, m.light.y)];   // there and back from the middle of its place
    const visit = list => {
      const left = new Set(list), seq = [m.start];
      let sum = light;
      while (left.size) {
        const a = seq[seq.length - 1], b = [...left].sort((p, q) => D[a][p] - D[a][q])[0];
        sum += D[a][b]; left.delete(b); seq.push(b);
      }
      return { len: sum + D[seq[seq.length - 1]][m.portal], places: passed([...seq, m.portal]) };
    };
    const want = best.seq.slice(1, -1), extras = m.places.filter(p => ['camp', 'memory', 'find'].includes(p.job)).map(p => p.i);
    return {
      known: { len: best.len, places: passed(best.seq), fights: need },
      lost: { len: len + D[now][m.portal], places: [...seen], fights: need },
      explore: { ...visit(new Set([...want, ...extras, m.light.i])), fights: need },
      all: { ...visit(all.filter(i => i !== m.start && i !== m.portal)), fights: m.anchors.length },
    };
  }

  // What is dealt out for a whole run: each floor's goals (no goal twice on a floor, or three times in a
  // run) and its find.
  function deal(id, seed) {
    const R = rngOf(seed * 31 + 17), have = GATES[id].floors.map(f => f.have);
    for (;;) {
      const deck = [...R.mix(GOALS), ...R.mix(GOALS)];
      let k = 0;
      const goals = have.map(n => deck.slice(k, (k += n)));
      if (goals.some(l => new Set(l).size < l.length)) continue;
      const finds = R.mix(FINDS).slice(0, 2);
      finds.splice(R.int(2), 0, 'hunter');
      return { goals, finds };
    }
  }

  // The floor's light: in a place off the straight way to the portal if there is one, away from its middle.
  function hideLight(m) {
    const R = rngOf(m.seed * 13 + 5), g = grid(m), s = stand(g, m.places[m.start]), d = walk(g, s.x, s.y);
    const l = m.places.filter(p => !['entry', 'portal', 'camp'].includes(p.job)).map(p => [p.off * 10 + R() * 9, p]).sort((a, b) => b[0] - a[0]);
    for (const [, p] of l) {
      const spots = [];
      for (let y = p.y + 130; y < p.y + p.H - 100; y += CELL * 2) for (let x = p.x + 100; x < p.x + p.W - 100; x += CELL * 2) if (d[cellAt(g, x, y)] < 1e8) spots.push([Math.hypot(x - p.cx, y - p.cy), x, y]);
      if (!spots.length) continue;
      const far = Math.max(...spots.map(q => q[0])), [, x, y] = R.pick(spots.filter(q => q[0] > far * 0.8));
      m.light = { i: p.i, x, y };
      return true;
    }
    return false;
  }

  // Tries a seed, then others made from it, until one passes. why: counts what was wrong with the rest
  function make(id, seed, LAYOUTS, floor = 0, why) {
    const dealt = deal(id, seed);
    for (let k = 0; k < 400; k++) {
      let m = attempt(id, (seed + floor * 104729 + k * 7919) | 0, LAYOUTS, floor, dealt);
      if (typeof m !== 'string' && !hideLight(m)) m = 'nowhere for the light';
      if (typeof m !== 'string') { m.asked = seed; m.tries = k + 1; return m; }
      if (why) why[m] = (why[m] || 0) + 1;
    }
    return null;
  }

  const api = { make, deal, check, grid, walk, stand, routes, cellAt, GATES, CELL, RUN, BODY, DOOR };
  if (typeof module !== 'undefined') module.exports = api; else root.Dungeon = api;
})(this);
